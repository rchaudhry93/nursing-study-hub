"""Generate only public labels. Never serialize entire practice records."""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def catalog():
    arcade = (ROOT / "assets/arcade.html").read_text()

    def data(name):
        start = re.search(r"const " + name + r"\s*=\s*", arcade).end()
        return json.JSONDecoder().raw_decode(arcade[start:])[0]

    modes = {m["id"]: m["name"] for m in data("modes")}
    rounds = []
    for prefix, bank in [("", data("games")), ("hard-", data("hardGames"))]:
        bank.update(symptoms=data("symptomRounds"), cases=data("patientCases"))
        for mode in modes:
            for row in bank[mode]:
                rounds.append([prefix + mode + "-" + row["id"], row["title"], mode, row["unit"]])
    guides = {key: row["title"] for key, row in data("guidePages").items()}
    labs = {}
    for key, title, tagline in re.findall(r'{id:"(n2-[\w-]+)",name:"([^"]+)",tagline:"([^"]+)"', arcade):
        topics = sorted({row["topic"] for row in data("n2MathBank") if row["mode"] == key})
        labs[key] = [title, tagline, *topics]
    if not labs or len(set(r[0] for r in rounds)) != len(rounds):
        raise ValueError("Check Arcade mode definitions and stable round IDs")

    pages = {}
    for path in sorted((ROOT / "learning-center").rglob("*.html")):
        body = path.read_text().split("<main>")[1].split("</main>")[0]
        title, *sections = [html.unescape(re.sub("<[^>]+>", "", s)).strip()
                            for s in re.findall(r"<h[12]>(.*?)</h[12]>", body, re.S)]
        pages[path.relative_to(ROOT).as_posix()] = [title, *[
            s for s in sections if not re.match(
                r"Self.check|Related lessons|Key terms at a glance|Course sources|References", s, re.I)]]
    return dict(pages=pages, modes=modes, units=data("unitNames"), rounds=rounds,
                guides=guides, labs=labs)


def javascript():
    return "const hubCatalog = " + json.dumps(
        catalog(), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";\n"


if __name__ == "__main__":
    target = ROOT / "assets/search-catalog.js"
    source = javascript()
    if "--check" in sys.argv:
        if target.read_text() != source:
            sys.exit("Stale catalog. Run python3 convika/search_catalog.py")
    else:
        target.write_text(source)
    print(len(source.encode()), "catalog bytes")
