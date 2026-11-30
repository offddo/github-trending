#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Collect GitHub Trending repositories for ten mainstream languages.

The upstream archive is intentionally left untouched. This collector writes to
 top-languages/YYYY/YYYY-MM-DD.md so the two data sources never overwrite one
 another.
"""
from __future__ import annotations

import datetime as dt
import logging
import os
import re
import time
from pathlib import Path

import requests
from pyquery import PyQuery as pq

# A curated set of ten widely used language ecosystems. Slugs are GitHub's
# /trending/{language} URL identifiers.
LANGUAGES = [
    ("python", "Python"),
    ("javascript", "JavaScript"),
    ("typescript", "TypeScript"),
    ("java", "Java"),
    ("c++", "C++"),
    ("c#", "C#"),
    ("go", "Go"),
    ("php", "PHP"),
    ("c", "C"),
    ("rust", "Rust"),
]
PER_LANGUAGE = int(os.getenv("TRENDING_PER_LANGUAGE", "25"))
OUTPUT_ROOT = Path("top-languages")
HEADERS = {
    "User-Agent": "github-trending-archive/1.0 (+https://github.com/offddo/github-trending)",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "en-US,en;q=0.9",
}
SESSION = requests.Session()
SESSION.headers.update(HEADERS)


def clean(value: str | None) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def fetch_language(slug: str, display_name: str) -> list[tuple[str, str, str]]:
    url = f"https://github.com/trending/{requests.utils.quote(slug, safe='')}"
    last_error = None
    for attempt in range(3):
        try:
            response = SESSION.get(url, timeout=30)
            response.raise_for_status()
            doc = pq(response.content)
            rows = doc("article.Box-row")
            repos = []
            for row in rows.items():
                item = pq(row)
                link = item("h2 a").attr("href") or item(".lh-condensed a").attr("href")
                if not link:
                    continue
                title = clean(item("h2 a").text() or item(".lh-condensed a").text())
                description = clean(item("p").text())
                if not title:
                    title = link.strip("/")
                if not link.startswith("/"):
                    continue
                repos.append((title, "https://github.com" + link, description))
                if len(repos) >= PER_LANGUAGE:
                    break
            if not repos:
                raise RuntimeError(f"{display_name}: 页面结构变化或未抓取到仓库")
            logging.info("%s: collected %d repositories", display_name, len(repos))
            return repos
        except (requests.RequestException, RuntimeError) as exc:
            last_error = exc
            if attempt < 2:
                time.sleep(2 ** attempt)
    raise RuntimeError(f"抓取 {display_name} 失败: {last_error}") from last_error


def main() -> None:
    today = dt.datetime.now(dt.timezone.utc).date()
    output = OUTPUT_ROOT / str(today.year) / f"{today.isoformat()}.md"
    output.parent.mkdir(parents=True, exist_ok=True)

    sections: list[str] = [f"## {today.isoformat()}", "", "> 自主采集：GitHub Trending · 每种语言最多 "
                           f"{PER_LANGUAGE} 个仓库", ""]
    failures = []
    for index, (slug, display_name) in enumerate(LANGUAGES):
        try:
            repos = fetch_language(slug, display_name)
            sections.extend([f"#### {display_name}", ""])
            for title, url, description in repos:
                sections.append(f"* [{title}]({url}):{description}")
            sections.append("")
        except Exception as exc:  # Keep successful language sections if one page fails.
            logging.exception("Unable to collect %s", display_name)
            failures.append(f"{display_name}: {exc}")
        if index < len(LANGUAGES) - 1:
            time.sleep(2)

    if not any(line.startswith("#### ") for line in sections):
        raise RuntimeError("所有语言抓取均失败，未写入空归档。")
    if failures:
        sections.extend(["#### 抓取状态", ""])
        sections.extend(f"* {failure}" for failure in failures)
    output.write_text("\n".join(sections).rstrip() + "\n", encoding="utf-8")
    logging.info("Wrote %s", output)
    if failures:
        logging.warning("%d language(s) failed: %s", len(failures), "; ".join(failures))


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    main()
