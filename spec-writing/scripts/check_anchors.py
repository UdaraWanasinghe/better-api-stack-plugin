#!/usr/bin/env python3
"""Check that every in-page anchor link in a Markdown file resolves to a heading.

Usage: python3 check_anchors.py SPEC.md [MORE.md ...]

Headings get GitHub-style slugs: links are reduced to their text, backticks
dropped, the rest lowercased, characters other than word characters, hyphens and
spaces removed, spaces turned into hyphens, and a repeated slug gets -1, -2, ...
Fenced code blocks are ignored, both for headings and for links. Exits 1 when
any link is missing, so it can gate a step.
"""

import re
import sys


def slugs_of(body: str) -> set[str]:
    """Return the set of anchor slugs the headings in *body* produce."""
    seen: dict[str, int] = {}
    slugs: set[str] = set()
    for match in re.finditer(r"^#{1,6} (.+?)\s*#*\s*$", body, flags=re.M):
        text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", match.group(1)).replace("`", "")
        slug = re.sub(r"[^\w\- ]", "", text.strip().lower()).replace(" ", "-")
        count = seen.get(slug, 0)
        seen[slug] = count + 1
        slugs.add(slug if count == 0 else f"{slug}-{count}")
    return slugs


def check(path: str) -> int:
    """Print the missing anchors of one file and return how many there are."""
    text = open(path, encoding="utf-8").read()
    body = re.sub(r"^(```|~~~).*?^\1", "", text, flags=re.S | re.M)
    slugs = slugs_of(body)
    links = re.findall(r"\]\(#([^)\s]+)\)", body)
    missing = sorted({link for link in links if link not in slugs})
    print(f"{path}: {len(slugs)} headings, {len(links)} anchor links, {len(missing)} missing")
    for link in missing:
        print(f"  missing: #{link}")
    return len(missing)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__.strip())
        sys.exit(2)
    sys.exit(1 if sum(check(p) for p in sys.argv[1:]) else 0)
