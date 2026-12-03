#!/usr/bin/env python3
"""
TEMPORARY (front-end development only): this script and the JSON it writes
stand in for the data platform (Popolitics/data ETL -> data-service). Not
the target architecture; see design.md, « Données et IA : solutions
temporaires ».

Builds lib/data/deputes.json from OFFICIAL open data (stdlib only):
- Assemblée nationale, AMO10 (sitting MPs, active mandates, organs):
  identity, group, constituency, profession;
- Assemblée nationale, Scrutins (17th legislature): participation rate;
- Ministère de l'Intérieur (data.gouv.fr): commune → constituency table;
- La Poste (base officielle des codes postaux): INSEE commune → postal code.
Photos: hot-linked from assemblee-nationale.fr (official portraits).
Party = official "rattachement financier" (PARPOL mandate). Party logos:
Wikimedia Commons (public domain, Renaissance CC BY-SA 4.0), hot-linked
thumbnails; parties without a free logo (e.g. PS) get a monogram in the UI.

Also builds lib/data/fiches.json (SERVER ONLY, MP detail page): latest
votes, alignment with the group, votes against the group, commission,
recent mandates, Assembly averages. All derived from the same open data.

And lib/data/scrutins.json (SERVER ONLY, ballot detail pages, by n°) for
the last 400 ballots + every solemn vote, censure motion and vote on a
whole text, with each MP's vote; lib/data/scrutins-index.json lists them
(home page). « En bref » is written with a fixed template (no AI).

Amendments (Assemblée nationale, Amendements + Dossiers législatifs):
per-MP counts in fiches.json, the amendment behind each amendment ballot
in its detail, and lib/data/amendements.json (SERVER ONLY, bill pages, by
dossier ref) for every bill that has a page. One file per kind of record,
not per record: the generated data stays a handful of files to review.

Usage: python3 scripts/build-deputes.py
       DATA_ROOT=/data python3 scripts/build-deputes.py
Downloads are kept like the bronze layer of the data lake (Popolitics/data,
lib/config.py, same DATA_ROOT variable): <DATA_ROOT>/AN/bronze/<file>, same
file name as the data repo when it already ingests the source
(scrutins.json.zip). Without DATA_ROOT: scripts/.cache. Point it at the data
lake to reuse its bronze files instead of downloading them again.
Paris, Lyon and Marseille are only known at city level in the commune
table: one of their postal codes returns every MP of the city.
"""
import collections, datetime, glob, html, io, json, os, re, shutil, sys, unicodedata, urllib.request, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "lib", "data", "deputes.json")
OUT_FICHES = os.path.join(HERE, "..", "lib", "data", "fiches.json")
OUT_SCRUTINS = os.path.join(HERE, "..", "lib", "data", "scrutins.json")
OUT_INDEX = os.path.join(HERE, "..", "lib", "data", "scrutins-index.json")
OUT_AMDTS = os.path.join(HERE, "..", "lib", "data", "amendements.json")
# same variable as the data repo (lib/config.py); file names under it are constants
DATA_ROOT = os.path.realpath(os.getenv("DATA_ROOT") or os.path.join(HERE, ".cache"))

AN = "https://data.assemblee-nationale.fr/static/openData/repository/17"
# name → (bronze path under DATA_ROOT, URL)
SOURCES = {
    "amo.zip": ("AN/bronze/amo10_deputes_actifs_mandats_actifs_organes.json.zip",
                f"{AN}/amo/deputes_actifs_mandats_actifs_organes/AMO10_deputes_actifs_mandats_actifs_organes.json.zip"),
    "scrutins.zip": ("AN/bronze/scrutins.json.zip", f"{AN}/loi/scrutins/Scrutins.json.zip"),
    "amendements.zip": ("AN/bronze/amendements.json.zip", f"{AN}/loi/amendements_div_legis/Amendements.json.zip"),
    "dossiers.zip": ("AN/bronze/dossiers_legislatifs.json.zip",
                     f"{AN}/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip"),
    "circo.xlsx": ("REF/bronze/communes_circonscriptions_2017.xlsx", "https://static.data.gouv.fr/resources/circonscriptions-legislatives-table-de-correspondance-des-communes-et-des-cantons-pour-les-elections-legislatives-de-2012-et-sa-mise-a-jour-pour-les-elections-legislatives-2017/20170411-141128/Table_de_correspondance_circo_legislatives2017-1.xlsx"),
    "cp.csv": ("REF/bronze/laposte_hexasmal.csv", "https://data.laposte.fr/data-fair/api/v1/datasets/laposte-hexasmal/raw"),
}
PHOTO = "https://www.assemblee-nationale.fr/dyn/static/tribun/17/photos/carre/{}.jpg"
# Party logos on Wikimedia Commons (file names), by PARPOL abbreviation.
LOGOS = {
    "RN": "Logo Rassemblement National.svg",
    "FI": "LFI Logo 2024.svg",
    "REP": "Les Républicains - logo (France, 2023).svg",
    "ECOLO": "Logo Les Écologistes (France).png",
    "HOR": "Logo Parti Politique Horizons - 2021.svg",
    "UDR": "UDR logo.png",
    "PCF": "Logo – Parti communiste français (2018).svg",
    "UDIE": "Logo UDI 2019.svg",
    "RE": "Renaissance-logotype-officiel.svg",
    "DEM": "MoDem logo 2019.svg",
}
# "Ensemble !" is a financing umbrella: the party is read from the group.
ENSEMBLE_PAR_GROUPE = {"EPR": ("Renaissance", "RE"), "Dem": ("MoDem", "DEM"), "HOR": ("Horizons", "HOR")}
# Short display names for long official labels
NOMS_COURTS = {"FI": "La France insoumise", "REP": "Les Républicains", "ECOLO": "Les Écologistes",
               "UDR": "UDR", "UDIE": "UDI", "PCF": "Parti communiste français", "RN": "Rassemblement national"}

# Overseas codes of the commune table → AN department number
OUTRE_MER = {"ZA": "971", "ZB": "972", "ZC": "973", "ZD": "974", "ZM": "976",
             "ZS": "975", "ZX": "977", "ZW": "986", "ZP": "987", "ZN": "988"}


def fetch(name):
    """Path of a source file, downloaded once into the bronze layout."""
    rel, url = SOURCES[name]
    path = os.path.join(DATA_ROOT, rel)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        print("download", rel, file=sys.stderr)
        req = urllib.request.Request(url, headers={"User-Agent": "popolitics-data-build"})
        with urllib.request.urlopen(req) as r, open(path + ".part", "wb") as f:
            shutil.copyfileobj(r, f)
        os.replace(path + ".part", path)
    return path


def as_list(x):
    return x if isinstance(x, list) else ([] if x is None else [x])


def slug(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


# ---------- MPs + groups ----------
amo = zipfile.ZipFile(fetch("amo.zip"))
organes = {}
acteurs = []
for n in amo.namelist():
    if n.startswith("json/organe/"):
        o = json.loads(amo.read(n))["organe"]
        organes[o["uid"]] = o
    elif n.startswith("json/acteur/"):
        acteurs.append(json.loads(amo.read(n))["acteur"])

# ---------- commune → constituency → postal codes ----------
xl = zipfile.ZipFile(fetch("circo.xlsx"))
ss = [html.unescape(re.sub(r"<[^>]+>", "", m))
      for m in re.findall(r"<si>(.*?)</si>", xl.read("xl/sharedStrings.xml").decode(), re.S)]
insee_circos = collections.defaultdict(set)
for r in re.findall(r"<row [^>]*>(.*?)</row>", xl.read("xl/worksheets/sheet1.xml").decode(), re.S)[1:]:
    row = {}
    for ref, t, v in re.findall(r'<c r="([A-Z]+)\d+"(?: s="\d+")?(?: t="(\w+)")?[^>]*>(?:<v>(.*?)</v>)?', r):
        row[ref] = ss[int(v)] if t == "s" and v else v
    dep, com, circ = row.get("A"), row.get("C"), row.get("E")
    if not (dep and com and circ):
        continue
    if dep in OUTRE_MER:
        num, insee = OUTRE_MER[dep], OUTRE_MER[dep] + com.zfill(3)[-2:]
    else:
        num = dep.zfill(2)
        insee = num + com.zfill(3)
    insee_circos[insee].add((num, circ))

cp_by_insee = collections.defaultdict(set)
with open(fetch("cp.csv"), encoding="latin-1") as f:
    for line in f:
        p = line.split(";")
        if len(p) > 2 and p[0][:1] != "#":
            cp_by_insee[p[0]].add(p[2])
# Paris / Lyon / Marseille: arrondissements carry the postal codes
for city, arr in (("75056", range(75101, 75121)), ("69123", range(69381, 69390)), ("13055", range(13201, 13217))):
    for a in arr:
        cp_by_insee[city] |= cp_by_insee.get(str(a), set())

cp_by_circo = collections.defaultdict(set)
for insee, circos in insee_circos.items():
    for c in circos:
        cp_by_circo[c] |= cp_by_insee.get(insee, set())

# ---------- participation + per-MP votes ----------
votes = collections.Counter()
dates = []
SCRUTINS = []  # (date, numero, titre court, sort, solennel)
RAW = []  # every ballot (MOC included): (date, numero, raw json) for the detail files
VOTES_DE = collections.defaultdict(list)  # uid → [(scrutin idx, position, position du groupe)]


def majorite(dn):
    """Group majority position COMPUTED from its votes (the published
    positionMajoritaire sometimes contradicts them); tie → None (split)."""
    n = {pos: len(as_list((dn.get(key) or {}).get("votant")))
         for key, pos in (("pours", "pour"), ("contres", "contre"), ("abstentions", "abstention"))}
    best = max(n.values())
    top = [p for p, v in n.items() if v == best]
    return top[0] if best and len(top) == 1 else None


def avant(t, prefixe, separateurs, motif):
    """Text after `prefixe` up to the first separator (or the end), if it
    fully matches `motif`; else None."""
    if not t.startswith(prefixe):
        return None
    morceau = re.split(separateurs, t[len(prefixe):], maxsplit=1)[0]
    return morceau if re.fullmatch(motif, morceau) else None


def titre_court(titre, dossier):
    """Short title derived from the official one (no invention): what was
    voted (amendment n°, article, whole text…) + the bill's name."""
    t = titre.strip().rstrip(".")
    m = re.match(r"l(?:e |')(sous-amendement|amendement) n° ?([\w-]+)", t)
    if m:
        quoi = f"{m.group(1).capitalize()} n° {m.group(2)}"
    elif t.startswith("l'ensemble"):
        quoi = "Vote sur l'ensemble"
    elif (art := avant(t, "l'article ", r" du | de la | de l'", r"[\w -]+")):
        quoi = f"Article {art.strip()}"
    elif (motion := avant(t, "la ", r" déposée| du | de la ", r"motion [^(]+")):
        quoi = motion[0].upper() + motion[1:]
    else:
        quoi = None
    # censure: "Motion de censure (49.3) · déposée par …", from the official title
    src = dossier or t
    if (m := re.search(r"motion de censure.*?article 49, alinéa (\d).*? par (.+)$", src, re.I)):
        return f"Motion de censure (49.{m.group(1)}) · déposée par {m.group(2)}"
    if quoi and dossier and dossier.lower().startswith(quoi.lower()):
        return dossier
    if quoi and dossier:
        return f"{quoi} · {dossier}"
    return t[0].upper() + t[1:]

sz = zipfile.ZipFile(fetch("scrutins.zip"))
for n in sz.namelist():
    if not n.endswith(".json"):
        continue
    s = json.loads(sz.read(n))["scrutin"]
    RAW.append((s["dateScrutin"], int(s["numero"]), n))
    if s["typeVote"]["codeTypeVote"] == "MOC":  # censure: only "pour" is recorded
        continue
    dates.append(s["dateScrutin"])
    dossier = ((s.get("objet") or {}).get("dossierLegislatif") or {}).get("libelle")
    idx = len(SCRUTINS)
    SCRUTINS.append((s["dateScrutin"], int(s["numero"]), titre_court(s["titre"], dossier),
                     s["sort"]["code"], s["typeVote"]["codeTypeVote"] == "SPS"))
    for g in as_list(s["ventilationVotes"]["organe"]["groupes"]["groupe"]):
        dn = g["vote"]["decompteNominatif"]
        maj = majorite(dn)
        for key, pos in (("pours", "pour"), ("contres", "contre"), ("abstentions", "abstention"), ("nonVotants", "non-votant")):
            for v in as_list((dn.get(key) or {}).get("votant")):
                if pos != "non-votant":
                    votes[v["acteurRef"]] += 1
                VOTES_DE[v["acteurRef"]].append((idx, pos, maj))
dates.sort()


def participation(uid, debut):
    held = len(dates) - __import__("bisect").bisect_left(dates, debut)
    return round(100 * votes[uid] / held) if held else None


# ---------- party logos (Commons thumbnails) ----------
def commons_thumbs(files):
    import urllib.parse
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "format": "json", "prop": "imageinfo", "iiprop": "url",
        "iiurlheight": 96, "titles": "|".join("File:" + f for f in files)})
    req = urllib.request.Request(url, headers={"User-Agent": "popolitics-data-build"})
    pages = json.load(urllib.request.urlopen(req))["query"]["pages"].values()
    norm = lambda t: t.removeprefix("File:").replace("_", " ")
    return {norm(p["title"]): p["imageinfo"][0]["thumburl"].split("?")[0] for p in pages if "imageinfo" in p}


logo_cache = os.path.join(DATA_ROOT, "REF", "bronze", "commons_logos.json")
if os.path.exists(logo_cache):
    THUMBS = json.load(open(logo_cache))
else:
    THUMBS = commons_thumbs(list(LOGOS.values()))
    json.dump(THUMBS, open(logo_cache, "w"), ensure_ascii=False)


def parti_de(ms, groupe_abr):
    pp = next((m for m in ms if m["typeOrgane"] == "PARPOL" and not m.get("dateFin")), None)
    if not pp:
        return None
    o = organes.get(pp["organes"]["organeRef"])
    abr, nom = o.get("libelleAbrev") or o.get("libelleAbrege"), o["libelle"]
    if abr == "NR":
        return None
    if abr == "ESBMP":
        nom, abr = ENSEMBLE_PAR_GROUPE.get(groupe_abr, ("Ensemble", "ENS"))
    nom = NOMS_COURTS.get(abr, nom)
    logo = THUMBS.get(LOGOS.get(abr, ""))
    return {"nom": nom, "abrege": abr, "logo": logo}


# ---------- output ----------
ORD = lambda n: "1re" if n == "1" else f"{n}e"
out, seen = [], collections.Counter()
for a in acteurs:
    uid = a["uid"]["#text"] if isinstance(a["uid"], dict) else a["uid"]
    ms = as_list(a["mandats"]["mandat"])
    mandat = next(m for m in ms if m["typeOrgane"] == "ASSEMBLEE")
    gp = next((m for m in ms if m["typeOrgane"] == "GP" and not m.get("dateFin")), None)
    groupe = organes.get(gp["organes"]["organeRef"]) if gp else None
    lieu = mandat["election"]["lieu"]
    ident = a["etatCivil"]["ident"]
    nom = f'{ident["prenom"]} {ident["nom"]}'
    base = slug(nom)
    seen[base] += 1
    num = lieu["numDepartement"]
    circ = lieu["numCirco"]
    out.append({
        "id": base if seen[base] == 1 else f"{base}-{seen[base]}",
        "uid": uid,
        "nom": nom,
        "nomTri": ident.get("alpha") or ident["nom"],
        "civilite": ident["civ"],
        "groupe": groupe["libelle"] if groupe else "Non inscrit",
        "groupeAbrege": groupe["libelleAbrege"] if groupe else "NI",
        "groupeCouleur": groupe.get("couleurAssociee") if groupe else None,
        "parti": parti_de(ms, groupe["libelleAbrege"] if groupe else "NI"),
        "departement": lieu["departement"],
        "numDepartement": num,
        "numCirco": int(circ),
        "circonscription": f'{lieu["departement"]} ({num}), {ORD(circ)} circ.',
        "codesPostaux": sorted(cp_by_circo.get((num, circ), set())),
        "participation": participation(uid, mandat["dateDebut"][:10]),
        "depuis": int(mandat["dateDebut"][:4]),
        "profession": (a.get("profession") or {}).get("libelleCourant") or None,
        "dateNaissance": a["etatCivil"]["infoNaissance"].get("dateNais"),
        "photo": PHOTO.format(uid.removeprefix("PA")),
    })

out.sort(key=lambda e: (e["numDepartement"].zfill(3), e["numCirco"]))
meta = {
    "generatedAt": datetime.date.today().isoformat(),
    "sources": ["data.assemblee-nationale.fr (AMO10, Scrutins, Amendements, Dossiers législatifs, 17e législature)",
                "data.gouv.fr (communes → circonscriptions)", "La Poste (codes postaux)"],
    "scrutins": len(dates),
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"meta": meta, "deputes": out}, f, ensure_ascii=False, separators=(",", ":"))
print(len(out), "MPs,", sum(1 for e in out if e["codesPostaux"]), "with postal codes,", len(dates), "ballots", file=sys.stderr)


# ---------- amendments ----------
# Every amendment of the legislature (Amendements.json.zip, ~1 GB unzipped),
# read once: per-MP counts (MP page), per-bill aggregates + adopted
# amendments (bill page), and the amendment behind each « amendement n° X »
# ballot (ballot page). Texts are re-read from the zip only when written.
def texte_brut(h, n=None):
    """HTML of the official text → plain text, cut at n chars on a word."""
    t = re.sub(r"<[^>]+>", " ", h if isinstance(h, str) else "")
    t = re.sub(r"\s+", " ", html.unescape(html.unescape(t))).strip()
    if n and len(t) > n:
        t = t[:n].rsplit(" ", 1)[0].rstrip(",;:.") + "…"
    return t


SORTS = {"Adopté": "adopte", "Rejeté": "rejete", "Tombé": "tombe", "Non soutenu": "non-soutenu", "Retiré": "retire"}


def etat_amdt(cv):
    if isinstance(cv.get("sort"), str):
        return SORTS.get(cv["sort"], "autre")
    e = cv["etatDesTraitements"]["etat"]["libelle"]
    if e.startswith("Irrecevable"):
        return "irrecevable"
    return "retire" if e == "Retiré" else "en-attente"


def lieu_amdt(po):
    o = organes.get(po) or {}
    if o.get("codeType") == "ASSEMBLEE":
        return "Séance publique"
    return (o.get("libelle") or "Commission").split(",")[0]


def texte(x):
    return x if isinstance(x, str) else None


dz = zipfile.ZipFile(fetch("dossiers.zip"))
TITRES_DOSSIER = {}
for n in dz.namelist():
    if n.startswith("json/dossierParlementaire/"):
        d = json.loads(dz.read(n))["dossierParlementaire"]
        TITRES_DOSSIER[d["uid"]] = d["titreDossier"]["titre"]

az = zipfile.ZipFile(fetch("amendements.zip"))
AMDT_DEPUTE = collections.defaultdict(lambda: {"deposes": 0, "cosignes": 0, "adoptes": 0, "adoptesListe": []})
AMDT_DOSSIER = collections.defaultdict(list)
AMDT_SEANCE = collections.defaultdict(list)  # (dossier ref, n°) → rows
for n in az.namelist():
    if not n.endswith(".json"):
        continue
    a = json.loads(az.read(n))["amendement"]
    cv = a["cycleDeVie"]
    sig = a["signataires"]
    aut = sig["auteur"]
    po = re.search(r"PO\d+", a["uid"][9:]).group(0)
    div = (a.get("pointeurFragmentTexte") or {}).get("division") or {}
    date = texte(cv.get("dateSort")) or texte(cv.get("dateDepot")) or ""
    cos = [c for c in as_list((sig.get("cosignataires") or {}).get("acteurRef")) if isinstance(c, str)]
    row = {"src": n, "uid": a["uid"], "dossier": n.split("/")[1], "numero": a["identification"]["numeroLong"],
           "organe": po, "date": date[:10], "etat": etat_amdt(cv), "type": aut["typeAuteur"],
           "auteur": texte(aut.get("acteurRef")), "groupe": texte(aut.get("groupePolitiqueRef")),
           "cosignataires": len(cos), "article": texte(div.get("articleDesignationCourte")),
           "signataires": texte_brut(texte(sig.get("libelle")))}
    AMDT_DOSSIER[row["dossier"]].append(row)
    if (organes.get(po) or {}).get("codeType") == "ASSEMBLEE":
        AMDT_SEANCE[(row["dossier"], row["numero"])].append(row)
    if row["auteur"] and row["type"] == "Député":
        d = AMDT_DEPUTE[row["auteur"]]
        d["deposes"] += 1
        if row["etat"] == "adopte":
            d["adoptes"] += 1
            d["adoptesListe"].append(row)
    for c in cos:
        AMDT_DEPUTE[c]["cosignes"] += 1

id_de = {e["uid"]: e["id"] for e in out}
ETAT_LIBELLE = {"adopte": "Adopté", "rejete": "Rejeté", "tombe": "Tombé", "non-soutenu": "Non soutenu",
                "retire": "Retiré", "irrecevable": "Irrecevable", "en-attente": "Pas encore examiné", "autre": "Autre"}


def groupe_amdt(r):
    if r["type"] == "Gouvernement":
        return {"abrege": "Gouv.", "nom": "Gouvernement", "couleur": None}
    if r["type"] == "Rapporteur":
        return {"abrege": "Rapp.", "nom": "Rapporteurs", "couleur": None}
    o = organes.get(r["groupe"]) or {}
    return {"abrege": o.get("libelleAbrege") or "NI", "nom": o.get("libelle") or "Non inscrit",
            "couleur": o.get("couleurAssociee")}


def amdt_json(r, expose=0, dispositif=0):
    """One amendment for the pages; texts re-read from the zip on demand."""
    g = groupe_amdt(r)
    j = {"uid": r["uid"], "numero": r["numero"], "lieu": lieu_amdt(r["organe"]), "date": r["date"],
         "article": r["article"], "etat": r["etat"], "signataires": r["signataires"],
         "auteurId": id_de.get(r["auteur"]), "groupe": g["abrege"], "couleur": g["couleur"],
         "cosignataires": r["cosignataires"]}
    if expose or dispositif:
        c = json.loads(az.read(r["src"]))["amendement"]["corps"].get("contenuAuteur") or {}
        if expose:
            j["expose"] = texte_brut(c.get("exposeSommaire"), expose)
        if dispositif:
            j["dispositif"] = texte_brut(c.get("dispositif"), dispositif)
    return j

print(sum(len(v) for v in AMDT_DOSSIER.values()), "amendments in", len(AMDT_DOSSIER), "bills", file=sys.stderr)


# ---------- detail pages (server only) ----------
TYPES_MANDAT = {
    "COMPER": "Commission", "CMP": "Commission mixte paritaire", "CNPE": "Commission d'enquête",
    "GP": "Groupe", "DELEG": "Délégation", "MISINFO": "Mission d'information",
    "ORGEXTPARL": "Organisme extérieur", "CONFPT": "Conférence des présidents",
    "GE": "Groupe d'études", "OFFPAR": "Office parlementaire", "COMSPSENAT": "Commission spéciale",
    "CNPS": "Commission spéciale", "MISINFOCOM": "Mission d'information", "MISINFOPRE": "Mission d'information",
}
by_uid = {e["uid"]: e for e in out}
fiches = {}
alignements = []
for a in acteurs:
    uid = a["uid"]["#text"] if isinstance(a["uid"], dict) else a["uid"]
    e = by_uid[uid]
    ms = as_list(a["mandats"]["mandat"])
    vs = sorted(VOTES_DE.get(uid, []), key=lambda v: (SCRUTINS[v[0]][0], SCRUTINS[v[0]][1]))
    exprimes = [v for v in vs if v[1] != "non-votant" and v[2]]
    alignes = sum(1 for v in exprimes if v[1] == v[2])
    ecarts = [v for v in exprimes if v[1] != v[2]]
    taux = round(100 * alignes / len(exprimes)) if exprimes else None
    if taux is not None:
        alignements.append(taux)

    def vote_json(v):
        d, num, titre, sort, solennel = SCRUTINS[v[0]]
        return {"date": d, "numero": num, "titre": titre, "sort": sort, "solennel": solennel,
                "position": v[1], "groupe": v[2]}

    com = next((m for m in ms if m["typeOrgane"] == "COMPER" and not m.get("dateFin")), None)
    activite = []
    for m in sorted(ms, key=lambda m: m.get("dateDebut") or "", reverse=True):
        t = m["typeOrgane"]
        if t not in TYPES_MANDAT or m.get("dateFin"):
            continue
        o = organes.get(m["organes"]["organeRef"]) or {}
        activite.append({"date": m["dateDebut"][:10], "type": TYPES_MANDAT[t],
                         "qualite": m["infosQualite"].get("libQualite") or "Membre",
                         "organe": o.get("libelle") or ""})
    fiches[e["id"]] = {
        "commission": {"nom": organes[com["organes"]["organeRef"]]["libelle"],
                       "qualite": com["infosQualite"].get("libQualite") or "Membre"} if com else None,
        "debutMandat": next(m for m in ms if m["typeOrgane"] == "ASSEMBLEE")["dateDebut"][:10],
        "votesExprimes": len(exprimes),
        "alignement": taux,
        "nbEcarts": len(ecarts),
        "derniersVotes": [vote_json(v) for v in vs[-6:][::-1]],
        "derniersEcarts": [vote_json(v) for v in ecarts[-3:][::-1]],
        "activite": activite[:5],
        "amendements": {
            "deposes": AMDT_DEPUTE[uid]["deposes"] if uid in AMDT_DEPUTE else 0,
            "cosignes": AMDT_DEPUTE[uid]["cosignes"] if uid in AMDT_DEPUTE else 0,
            "adoptes": AMDT_DEPUTE[uid]["adoptes"] if uid in AMDT_DEPUTE else 0,
            "derniersAdoptes": [{**amdt_json(r, expose=220), "dossier": r["dossier"],
                                 "dossierTitre": TITRES_DOSSIER.get(r["dossier"])}
                                for r in sorted(AMDT_DEPUTE[uid]["adoptesListe"] if uid in AMDT_DEPUTE else [],
                                                key=lambda r: r["date"], reverse=True)[:3]],
        },
    }

parts = [e["participation"] for e in out if e["participation"] is not None]
moyennes = {"participation": round(sum(parts) / len(parts)), "alignement": round(sum(alignements) / len(alignements)),
            "votesExprimes": round(sum(f["votesExprimes"] for f in fiches.values()) / len(fiches)),
            "amendementsDeposes": round(sum(f["amendements"]["deposes"] for f in fiches.values()) / len(fiches))}
with open(OUT_FICHES, "w", encoding="utf-8") as f:
    json.dump({"meta": meta, "moyennes": moyennes, "fiches": fiches}, f, ensure_ascii=False, separators=(",", ":"))
print(len(fiches), "detail pages, averages", moyennes, file=sys.stderr)


# ---------- ballot detail files (server only) ----------
TYPE_LIBELLE = {"SPS": "Vote solennel", "SPO": "Scrutin public", "MOC": "Motion de censure"}
POS_FR = {"pour": "pour", "contre": "contre", "abstention": "abstention"}
RAW.sort()
garder = {num for _, num, _ in RAW[-400:]}
details = {}
for d, num, n in RAW:
    s = json.loads(sz.read(n))["scrutin"]
    code = s["typeVote"]["codeTypeVote"]
    if num in garder or code in ("SPS", "MOC") or s["titre"].startswith("l'ensemble"):
        details[num] = s

uid_int = lambda r: int(r.removeprefix("PA"))
index = []
AMDT_LIES = {}  # amendment uid → ballot n°
DETAILS = {}  # n° → ballot detail
for num, s in sorted(details.items()):
    code = s["typeVote"]["codeTypeVote"]
    dossier = (s.get("objet") or {}).get("dossierLegislatif") or None
    dc = s["syntheseVote"]["decompte"]
    decompte = {"pour": int(dc["pour"]), "contre": int(dc["contre"]), "abstention": int(dc["abstentions"]),
                "nonVotants": int(dc["nonVotants"])}
    groupes = []
    for g in as_list(s["ventilationVotes"]["organe"]["groupes"]["groupe"]):
        o = organes.get(g["organeRef"]) or {}
        dn = g["vote"]["decompteNominatif"]
        votes_g = {}
        deleg = []
        for key, pos in (("pours", "pour"), ("contres", "contre"), ("abstentions", "abstention"), ("nonVotants", "nonVotants")):
            vs = as_list((dn.get(key) or {}).get("votant"))
            votes_g[pos] = [uid_int(v["acteurRef"]) for v in vs]
            deleg += [uid_int(v["acteurRef"]) for v in vs if v.get("parDelegation") == "true"]
        groupes.append({"ref": g["organeRef"], "nom": o.get("libelle") or "Groupe dissous",
                        "abrege": o.get("libelleAbrege") or "?", "couleur": o.get("couleurAssociee"),
                        "membres": int(g.get("nombreMembresGroupe") or 0),
                        "position": majorite(dn), **votes_g, "delegation": deleg})
    groupes.sort(key=lambda g: -g["membres"])
    sort = s["sort"]["code"]
    requis = int(s["syntheseVote"].get("nbrSuffragesRequis") or 0) or None
    # « En bref »: fixed template, no AI
    def camp(pos):
        # non-inscrits are not a group: no collective position
        return [g["abrege"] for g in groupes if g["abrege"] != "NI" and g["position"] == pos
                and (g["pour"] or g["contre"] or g["abstention"])]
    if code == "MOC":
        en_bref = (f"La motion de censure a recueilli {decompte['pour']} voix, "
                   f"{'au-dessus' if sort == 'adopté' else 'en dessous'} de la majorité absolue de {requis or 289}.")
        if camp("pour"):
            en_bref += f" Groupes l'ayant votée : {', '.join(camp('pour'))}."
    else:
        en_bref = f"{'Adopté' if sort == 'adopté' else 'Rejeté'} par {decompte['pour']} voix pour et {decompte['contre']} contre."
        for pos, lib in (("pour", "Pour"), ("contre", "Contre"), ("abstention", "Abstention")):
            if camp(pos):
                en_bref += f" {lib} : {', '.join(camp(pos))}."
    detail = {
        "uid": s["uid"], "numero": num, "date": s["dateScrutin"], "type": code, "typeLibelle": TYPE_LIBELLE.get(code, "Scrutin"),
        "titre": s["titre"].strip(), "titreCourt": titre_court(s["titre"], (dossier or {}).get("libelle")),
        "sort": sort, "dossier": {"libelle": dossier["libelle"], "ref": dossier["dossierRef"]} if dossier else None,
        "demandeur": (s.get("demandeur") or {}).get("texte"),
        "votants": int(s["syntheseVote"]["nombreVotants"]), "exprimes": int(s["syntheseVote"]["suffragesExprimes"]),
        "requis": requis, "decompte": decompte, "enBref": en_bref, "groupes": groupes,
        "amendement": None,
    }
    m = re.match(r"l(?:e |')(?:sous-)?amendement n° ?([\w-]+)", s["titre"].strip())
    if m and dossier:
        cands = AMDT_SEANCE.get((dossier["dossierRef"], m.group(1)), [])
        memes = [r for r in cands if r["date"] == s["dateScrutin"]] or (cands if len(cands) == 1 else [])
        if memes:
            detail["amendement"] = amdt_json(memes[0], expose=1500, dispositif=1200)
            AMDT_LIES[memes[0]["uid"]] = num
    DETAILS[str(num)] = detail
    index.append({k: detail[k] for k in ("uid", "numero", "date", "type", "typeLibelle", "titreCourt", "sort",
                                         "requis", "decompte", "enBref", "votants")})

index.sort(key=lambda x: (x["date"], x["numero"]), reverse=True)
with open(OUT_INDEX, "w", encoding="utf-8") as f:
    json.dump({"meta": meta, "scrutins": index}, f, ensure_ascii=False, separators=(",", ":"))
with open(OUT_SCRUTINS, "w", encoding="utf-8") as f:
    json.dump({"meta": meta, "scrutins": DETAILS}, f, ensure_ascii=False, separators=(",", ":"))
print(len(index), "ballot details", file=sys.stderr)


# ---------- amendments per bill (server only, bill page) ----------
refs = {d["dossier"]["ref"] for d in DETAILS.values() if d["dossier"]}
TEXTES_AMDTS = {}  # dossier ref → amendments of the bill
for ref in sorted(refs):
    rows = AMDT_DOSSIER.get(ref, [])
    if not rows:
        continue
    lieux, groupes = {}, {}
    for r in rows:
        lieux.setdefault(r["organe"], {"nom": lieu_amdt(r["organe"]), "deposes": 0, "adoptes": 0})
        g = groupe_amdt(r)
        groupes.setdefault(g["abrege"], {**g, "deposes": 0, "adoptes": 0})
        for x in (lieux[r["organe"]], groupes[g["abrege"]]):
            x["deposes"] += 1
            x["adoptes"] += r["etat"] == "adopte"
    adoptes = sorted((r for r in rows if r["etat"] == "adopte"), key=lambda r: (r["date"], r["uid"]), reverse=True)
    doc = {
        "ref": ref, "total": len(rows),
        "etats": dict(collections.Counter(r["etat"] for r in rows)),
        "lieux": sorted(lieux.values(), key=lambda x: (x["nom"] != "Séance publique", -x["deposes"])),
        "groupes": sorted(groupes.values(), key=lambda x: -x["deposes"]),
        "adoptes": [{**amdt_json(r, expose=360), "scrutin": AMDT_LIES.get(r["uid"])} for r in adoptes],
    }
    TEXTES_AMDTS[ref] = doc
with open(OUT_AMDTS, "w", encoding="utf-8") as f:
    json.dump({"meta": meta, "textes": TEXTES_AMDTS}, f, ensure_ascii=False, separators=(",", ":"))
print(len(TEXTES_AMDTS), "bills with amendments", file=sys.stderr)
