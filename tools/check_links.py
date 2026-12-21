#!/usr/bin/env python3
"""Link check. Standard library only.

Checks that every local href / src in every HTML page, and every file path in
each case-studies/<slug>/study.json, exists in the repo. External links are
listed but not fetched. tel: links are an error (no phone numbers on the site).

Usage: python3 tools/check_links.py      exit 1 if anything is missing
"""
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", ".venv", "venv", "node_modules", "tools"}


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.found = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ("href", "src") and value is not None:
                self.found.append((self.getpos()[0], value))


def html_files():
    for p in sorted(ROOT.rglob("*.html")):
        if not SKIP_DIRS.intersection(p.relative_to(ROOT).parts):
            yield p


def resolve(page, url):
    """Return the repo path a local URL points to."""
    path = unquote(urlsplit(url).path)
    target = ROOT / path.lstrip("/") if path.startswith("/") else page.parent / path
    if path.endswith("/") or target.is_dir():
        target = target / "index.html"
    return target


def main():
    missing, external = [], set()

    for page in html_files():
        rel = page.relative_to(ROOT)
        parser = Links()
        parser.feed(page.read_text(encoding="utf-8"))
        for line, url in parser.found:
            parts = urlsplit(url)
            if parts.scheme == "tel":
                missing.append(f"{rel}:{line} tel: link not allowed ({url})")
            elif parts.scheme in ("http", "https"):
                external.add(url)
            elif parts.scheme in ("mailto", "data", "javascript") or url.startswith("#"):
                continue
            elif not resolve(page, url).exists():
                missing.append(f"{rel}:{line} {url}")

    for study in sorted((ROOT / "case-studies").glob("*/study.json")):
        folder = study.parent
        rel = study.relative_to(ROOT)
        d = json.loads(study.read_text(encoding="utf-8"))
        paths = [x["file"] for x in d.get("sql", []) + d.get("python", [])]
        paths += [x["notebook"] for x in d.get("python", []) if x.get("notebook")]
        paths += [f["evidence"] for f in d.get("findings", [])]
        paths += [f["evidence"] for f in d.get("figures", [])]
        paths += [s["evidence"] for s in d.get("story", [])]
        if d.get("chart"):
            paths.append(d["chart"]["file"])
        for s in d.get("data", {}).get("sources", []):
            external.add(s["url"])
        dash = d.get("dashboards") or {}
        if dash.get("tableau"):
            paths.append(dash["tableau"]["mobileImage"])
            external.add(dash["tableau"]["url"])
        if dash.get("powerbi"):
            pb = dash["powerbi"]
            if pb.get("url"):
                external.add(pb["url"])
            if pb.get("mobileImage"):
                paths.append(pb["mobileImage"])
            if pb.get("screenshots"):
                paths += pb["screenshots"]
            if pb.get("file"):
                paths.append(pb["file"])
        if d.get("data", {}).get("url"):
            external.add(d["data"]["url"])
        for p in paths:
            if not (folder / p).exists():
                missing.append(f"{rel} {p}")

    print(f"External links (not fetched): {len(external)}")
    for u in sorted(external):
        print(f"  {u}")
    if missing:
        print(f"Missing local targets: {len(missing)}")
        for m in missing:
            print(f"  {m}")
        sys.exit(1)
    print("All local links resolve.")


if __name__ == "__main__":
    main()
