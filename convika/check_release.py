"""Require a new Version history entry before releasing the portable Hub."""

import argparse
from html import unescape
from pathlib import Path
import re
from urllib.request import Request, urlopen


VERSION = r"v(\d+)\.(\d+)(?:\.(\d+))?"
HISTORY = re.compile(r'<dialog\b[^>]*\bid="version-history"[^>]*>(.*?)</dialog>', re.S)
ITEM = re.compile(r"<li>\s*<strong>(" + VERSION + r")</strong>\s*·\s*([^<]+)</li>")


def version_key(version):
    major, minor, patch = re.fullmatch(VERSION, version).groups()
    return int(major), int(minor), int(patch or 0)


def history(page):
    dialogs = HISTORY.findall(page.decode("utf-8"))
    if len(dialogs) != 1:
        raise ValueError("Expected one Version history dialog")
    entries = [
        (match[1], " ".join(unescape(match[5]).split()))
        for match in ITEM.finditer(dialogs[0])
    ]
    if not entries or len(entries) != dialogs[0].count("<li>"):
        raise ValueError("Every history row must have a version and a release note")
    if any(not note for _, note in entries):
        raise ValueError("Release notes must not be empty")
    versions = [version_key(version) for version, _ in entries]
    if any(newer <= older for newer, older in zip(versions, versions[1:])):
        raise ValueError("History versions must be unique and in descending order")
    return entries


def read_page(location):
    if location.startswith("https://"):
        request = Request(location, headers={"User-Agent": "Nursing Study Hub release check/1.0"})
        with urlopen(request, timeout=20) as response:
            return response.read()
    return Path(location).read_bytes()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Exact packaged index.html")
    parser.add_argument("previous", help="Previous production HTML file or HTTPS URL")
    parser.add_argument("--version", required=True)
    parser.add_argument("--note", required=True)
    parser.add_argument("--published", help="Canonical HTTPS URL after deployment")
    args = parser.parse_args()
    try:
        candidate = args.candidate.read_bytes()
        previous = history(read_page(args.previous))
        expected = [(args.version, " ".join(args.note.split())), *previous]
        if history(candidate) != expected:
            raise ValueError("Candidate must add the approved version and note above all prior history")
        if args.published:
            if not args.published.startswith("https://"):
                raise ValueError("Published URL must use HTTPS")
            if read_page(args.published) != candidate:
                raise ValueError("Published HTML does not match the verified candidate")
    except (OSError, ValueError) as error:
        parser.exit(1, f"Release history check failed: {error}\n")
    print(f"{args.version} Version history verified" + (" on the live site" if args.published else " for upload"))


if __name__ == "__main__":
    main()
