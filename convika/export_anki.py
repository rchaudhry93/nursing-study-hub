"""Refresh the hub's practice cards from a copy of the current Anki collection."""

import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sqlite3


SEPARATOR = "\x1f"
FINAL = "N1 Comprehensive Final"
DECK_TOPICS = {
    "N1": "Protection and Regulation",
    "Maternity": "Maternity and Newborn",
    "NDEE Diabetes and Nutrition": "Nutrition, Diabetes, Fluids and Elimination",
    "Neuro Muscular": "Neuro, Sensory, Mobility and Skin",
}
BLOCK_TAGS = {"br", "div", "li", "p"}
PAYLOAD = re.compile(r'(<script type="application/json" id="flashcard-data">)(.*?)(</script>)', re.S)


class CardText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data.replace("\xa0", " "))

    def handle_starttag(self, tag, attrs):
        if tag == "img":
            raise ValueError("A flashcard question or answer includes an image")
        if tag in BLOCK_TAGS:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in BLOCK_TAGS:
            self.parts.append("\n")

    def text(self):
        lines = (" ".join(line.split()) for line in "".join(self.parts).splitlines())
        return "\n".join(line for line in lines if line)


def plain(value):
    if "[sound:" in value:
        raise ValueError("A flashcard question or answer includes audio")
    parser = CardText()
    parser.feed(value)
    parser.close()
    return parser.text()


def read_cards(collection):
    fields = {}
    for note_type, field in collection.execute("SELECT ntid, name FROM fields ORDER BY ntid, ord"):
        fields.setdefault(note_type, []).append(field)

    cards = []
    rows = collection.execute("""
        SELECT d.name, n.mid, n.flds, c.ord
        FROM cards c
        JOIN decks d ON d.id = CASE WHEN c.odid != 0 THEN c.odid ELSE c.did END
        JOIN notes n ON n.id = c.nid
        ORDER BY n.id, c.ord
    """)
    for full_deck, note_type, raw_fields, template in rows:
        hierarchy = full_deck.split(SEPARATOR)
        root, leaf = hierarchy[0], hierarchy[-1]
        if root not in ("N1", FINAL):
            continue
        if template != 0:
            raise ValueError(f"Unsupported Anki card template {template} in {full_deck!r}")
        values = dict(zip(fields[note_type], raw_fields.split(SEPARATOR)))
        question = plain(values.get("Question") or values["Front"])
        answer = plain(values.get("Answer") or values["Back"])
        if root == FINAL:
            deck = FINAL
            topic = plain(values["Topic"]).partition(" / ")[0]
            priority = re.sub(r"^\d+\s+", "", leaf)
        else:
            deck = leaf
            topic = DECK_TOPICS.get(leaf, "")
            priority = ""
        source = plain(values.get("Course source") or values.get("Source") or "")
        cards.append(dict(
            question=question, answer=answer, deck=deck, topic=topic,
            source=source, priority=priority,
        ))
    if not cards:
        raise ValueError("No Nursing I cards were found in the collection.")
    return cards


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--collection-copy", required=True, type=Path)
    parser.add_argument("--hub", required=True, type=Path)
    args = parser.parse_args()
    with sqlite3.connect(args.collection_copy.resolve().as_uri() + "?mode=rw", uri=True) as collection:
        collection.execute("PRAGMA query_only=ON")
        collection.create_collation("unicase", lambda left, right:
            (left.casefold() > right.casefold()) - (left.casefold() < right.casefold()))
        cards = read_cards(collection)
    markup = args.hub.read_text()
    # Carry reviews forward only while the original note still matches.
    match = PAYLOAD.search(markup)
    if not match:
        raise ValueError("Missing flashcard payload in the hub")
    prior = json.loads(match[2])

    def identity(card):
        return card["deck"], card["question"], card["answer"]

    reviews = {
        identity(card): {key: card[key] for key in ("reviewQuestion", "reviewAnswer", "reviewSource", "explanation") if key in card}
        for card in prior
    }
    for card in cards:
        card.update(reviews.get(identity(card), {}))
    data = json.dumps(cards, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    updated, replaced = PAYLOAD.subn(lambda match: match[1] + data + match[3], markup)
    if replaced != 1:
        raise ValueError("Expected one flashcard payload in the hub")
    args.hub.write_text(updated)
    print(f"{len(cards)} cards from the selected Nursing I decks")
    for name, count in Counter(card["deck"] for card in cards).most_common():
        print(f"{count:4}  {name}")


if __name__ == "__main__":
    main()
