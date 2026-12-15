"""Refresh the static catalog offer on the twelve pages that share it."""

from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PLANTS = ("ortensia", "pothos", "anthurium", "dipladenia", "monstera", "phalaenopsis")
PAGES = (
    "prodotti", "piante-verdi", "piante-da-fiore", "vivai-produttori", "garden-center", "grossisti",
    *PLANTS,
)
START = "<!-- Catalog offer -->"
END = "<!-- /Catalog offer -->"
PATTERN = re.compile(re.escape(START) + r".*?" + re.escape(END), re.S)


def main():
    markup = (ROOT / "components/catalog-offer.html").read_text().strip()
    stale = []
    for slug in PAGES:
        path = ROOT / f"{slug}.html"
        source = path.read_text()
        offer = markup
        if slug in PLANTS:
            offer = offer.replace("disponibilita#scrivici", f"disponibilita&amp;pianta={slug.capitalize()}#scrivici")
        replacement = f"{START}\n{offer}\n{END}"
        updated, count = PATTERN.subn(lambda _: replacement, source)
        if count != 1:
            raise SystemExit(f"{path.name}: expected one catalog offer, found {count}.")
        if source != updated:
            stale.append(path.name)
            if "--check" not in sys.argv:
                path.write_text(updated)
    if stale and "--check" in sys.argv:
        raise SystemExit("Catalog offer differs from the shared fragment: " + ", ".join(stale))


if __name__ == "__main__":
    main()
