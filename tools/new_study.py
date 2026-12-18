#!/usr/bin/env python3
"""Create a case-study folder, its page stub and a study.json skeleton.

Usage: python3 tools/new_study.py <slug> [--title "Study title"] [--role "Pricing / category"]

Creates case-studies/<slug>/ with index.html, study.json and the sql/, python/,
data/ and img/ folders, and adds a coming-soon entry to data/studies.json.
Standard library only.
"""
import argparse
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://vardaangupta.com"

STUB = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Vardaan Gupta</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary">
<script>try{{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}}catch(e){{}}</script>
<link rel="preload" href="/assets/fonts/EBGaramond-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<script src="/assets/js/theme.js" defer></script>
<script src="/assets/js/study.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap-wide bar">
    <a class="site-name" href="/">Vardaan Gupta</a>
    <nav class="site-nav" aria-label="Main">
      <ul>
        <li><a href="/">Case studies</a></li>
        <li><a href="/about.html">About</a></li>
        <li><a href="/contact.html">Contact</a></li>
        <li><button class="theme-toggle" type="button" hidden>Dark mode</button></li>
      </ul>
    </nav>
  </div>
</header>
<main id="main">
  <article class="wrap" id="study" data-slug="{slug}">
    <p class="status">Loading the case study…</p>
    <noscript><p>This page needs JavaScript. The study's code and data are <a href="https://github.com/VGupta05/portfolio/tree/main/case-studies/{slug}">on GitHub</a>.</p></noscript>
  </article>
</main>
<footer class="site-footer">
  <div class="wrap-wide">
    <p>© 2027 Vardaan Gupta. Public data only.</p>
    <p><a href="https://github.com/VGupta05/portfolio">Source on GitHub</a></p>
  </div>
</footer>
</body>
</html>
"""


def skeleton(slug, number, title, role):
    return {
        "slug": slug,
        "status": "coming-soon",
        "number": number,
        "title": title,
        "role": role,
        "question": "Placeholder question?",
        "headline": "",
        "data": {
            "name": "Placeholder dataset",
            "url": "https://example.com/placeholder-data",
            "license": "Placeholder licence",
            "credit": "Placeholder credit line",
            "notes": [],
        },
        "sql": [],
        "python": [],
        "dashboards": {"tableau": None, "powerbi": None},
        "findings": [],
        "nextSteps": [],
        "caveats": [],
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("slug")
    ap.add_argument("--title", default="Placeholder study title")
    ap.add_argument("--role", default="Placeholder role")
    args = ap.parse_args()

    if not re.fullmatch(r"[a-z0-9-]+", args.slug):
        sys.exit("slug must match ^[a-z0-9-]+$")
    folder = ROOT / "case-studies" / args.slug
    if folder.exists():
        sys.exit(f"{folder.relative_to(ROOT)} already exists")

    index_path = ROOT / "data" / "studies.json"
    studies = json.loads(index_path.read_text()) if index_path.exists() else []
    if any(s["slug"] == args.slug for s in studies):
        sys.exit(f"{args.slug} is already in data/studies.json")
    number = max((s["number"] for s in studies), default=0) + 1

    for sub in ("sql", "python", "data", "img"):
        (folder / sub).mkdir(parents=True)
        (folder / sub / ".gitkeep").touch()

    study = skeleton(args.slug, number, args.title, args.role)
    (folder / "study.json").write_text(json.dumps(study, indent=2, ensure_ascii=False) + "\n")
    (folder / "index.html").write_text(STUB.format(
        title=html.escape(args.title),
        description=html.escape(study["question"]),
        url=f"{SITE}/case-studies/{args.slug}/",
        slug=args.slug,
    ))

    studies.append({k: study[k] for k in ("slug", "status", "number", "title", "role", "headline")})
    index_path.parent.mkdir(parents=True, exist_ok=True)
    index_path.write_text(json.dumps(studies, indent=2, ensure_ascii=False) + "\n")

    print(f"Created case-studies/{args.slug}/ (study {number}, coming-soon) and updated data/studies.json")
    print("Next: fill in study.json, update the stub's title and description, add SQL and Python, set status to live.")


if __name__ == "__main__":
    main()
