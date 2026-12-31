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
<meta property="og:type" content="website">
<meta property="og:site_name" content="Vardaan Gupta">
<meta property="og:title" content="{title} · Vardaan Gupta">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://vardaangupta.com/assets/img/og-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Vardaan Gupta, merchandising analyst in Minneapolis">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title} · Vardaan Gupta">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="https://vardaangupta.com/assets/img/og-card.png">
<meta name="twitter:image:alt" content="Vardaan Gupta, merchandising analyst in Minneapolis">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"Person","name":"Vardaan Gupta","url":"https://vardaangupta.com","email":"hello@vardaangupta.com","sameAs":["https://www.linkedin.com/in/var-gupta","https://github.com/VGupta05"]}}</script>
<script>try{{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}}catch(e){{}}</script>
<link rel="preload" href="/assets/fonts/InstrumentSerif-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Inter-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="study.json" as="fetch" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=31">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<script src="/assets/js/ga.js?v=3" defer></script>
<script src="/assets/js/theme.js?v=5" defer></script>
<script src="/assets/js/site.js?v=14" defer></script>
<script src="/assets/js/resume.js?v=3" defer></script>
<script src="/assets/js/study.js?v=32" defer></script>
</head>
<body data-page="work" data-clarity-unmask="true">
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap bar">
    <a class="site-name" href="/" data-cursor="Home">Vardaan Gupta</a>
    <nav class="site-nav" aria-label="Main">
      <a href="/about.html" data-p="about">About</a>
      <a href="/#work" data-p="work">Work</a>
      <a href="#contact" data-p="contact">Contact</a>
      <a href="/assets/resume-web.pdf?v=3" data-resume data-cursor="View">Résumé</a>
      <button class="theme-toggle" type="button" aria-label="Toggle colour theme" hidden></button>
    </nav>
  </div>
</header>
<main id="main">
<article id="study" data-slug="{slug}">
  <section class="ch short"><div class="wrap"><p class="status">Loading the case study…</p>
  <noscript><p>This page needs JavaScript. The study's code and data are <a href="https://github.com/VGupta05/portfolio/tree/main/case-studies/{slug}">on GitHub</a>.</p></noscript></div></section>
</article>
</main>
<footer class="site-footer" id="contact" data-section="contact">
  <div class="wrap">
    <div class="say">
      <h2>Say hello</h2>
      <div class="mail"><a href="mailto:hello@vardaangupta.com" data-cursor="Email">hello@vardaangupta.com</a><button type="button" class="fill" id="copy" data-copy="hello@vardaangupta.com">Copy</button><span id="copied" aria-live="polite"></span></div>
      <div class="links"><a href="https://www.linkedin.com/in/var-gupta" target="_blank" rel="noopener">LinkedIn</a><a href="https://github.com/VGupta05" target="_blank" rel="noopener">GitHub</a><a href="/assets/resume-web.pdf?v=3" data-resume data-cursor="View">Résumé</a></div>
    </div>
    <div class="base">
      <div class="clocks"><span>Seattle <b id="sea">--:--</b></span><span>Minneapolis <b id="msp">--:--</b></span><span id="updated"></span></div>
      <p>© <span id="year">2026</span> Vardaan Gupta. Public data only. <a href="https://github.com/VGupta05/portfolio" target="_blank" rel="noopener">Source on GitHub</a></p>
    </div>
  </div>
</footer>
</body>
</html>
"""


ASSET = r'(/assets/[A-Za-z0-9_./-]+)[?]v=([0-9]+)'


def current_versions(page):
    # Give the stub the newest ?v= numbers the site uses, so the ones typed into STUB never go stale.
    latest = {}
    for other in ROOT.rglob('*.html'):
        for path, v in re.findall(ASSET, other.read_text(encoding='utf-8')):
            latest[path] = max(int(v), latest.get(path, 0))
    return re.sub(ASSET, lambda m: f'{m[1]}?v={latest.get(m[1], m[2])}', page)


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
    (folder / "index.html").write_text(current_versions(STUB.format(
        title=html.escape(args.title),
        description=html.escape(study["question"]),
        url=f"{SITE}/case-studies/{args.slug}/",
        slug=args.slug,
    )))

    studies.append({k: study[k] for k in ("slug", "status", "number", "title", "role", "headline")})
    index_path.parent.mkdir(parents=True, exist_ok=True)
    index_path.write_text(json.dumps(studies, indent=2, ensure_ascii=False) + "\n")

    print(f"Created case-studies/{args.slug}/ (study {number}, coming-soon) and updated data/studies.json")
    print("Next: fill in study.json, update the stub's title and description, add SQL and Python, set status to live.")


if __name__ == "__main__":
    main()
