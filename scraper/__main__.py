"""Run with: python -m scraper"""
import argparse
import json
import sys
from datetime import datetime
from pathlib import Path

from . import parse, report
from .fetch import Fetcher
from .sources import SOURCES, Source

MIN_TEXT = 200
MAX_TEXT = 6000


def collect(source: Source, fetcher: Fetcher, max_ads: int) -> dict:
    page = fetcher.get(source.url)
    result = {"key": source.key, "name": source.name, "url": source.url,
              "question": source.question, "has_usernames": source.has_usernames,
              "outcome": page.outcome, "status": page.status, "detail": page.detail,
              "text": "", "key_sentences": [], "ads": []}
    if page.outcome != "ok":
        return result
    document = parse.read(page.html)
    if source.listing:
        links = parse.ad_links(document, page.url, max_ads)
        result["ads"] = [collect_ad(url, card, fetcher) for url, card in links]
        if not links:
            result["outcome"] = "no_ads"
        return result
    text = parse.redact(document.text)
    result["text"] = text[:MAX_TEXT]
    result["key_sentences"] = parse.key_sentences(text)
    if len(text) < MIN_TEXT:
        result["outcome"] = "thin"
    return result


def collect_ad(url: str, card: str, fetcher: Fetcher) -> dict:
    page = fetcher.get(url)
    document = parse.read(page.html) if page.outcome == "ok" else parse.Document()
    card, text = parse.redact(card), parse.redact(document.text)
    title = card.split("\n")[0] or parse.redact(document.title) or "بدون عنوان"
    # Judge by the ad itself: the end of an ad page often lists other people's ads.
    own_text = text[:2000]
    return {"url": url, "title": title, "outcome": page.outcome, "status": page.status,
            "seller": parse.seller_type(f"{card}\n{own_text}"),
            "relevant": parse.is_relevant(f"{card}\n{document.title}"),
            "prices": parse.prices(f"{card}\n{own_text}"), "text": own_text}


def main(argv: list[str] | None = None, sources: list[Source] = SOURCES) -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    options = argparse.ArgumentParser(prog="python -m scraper", description="جمع‌آوری داده‌ی رقبا")
    options.add_argument("--only", nargs="+", choices=[s.key for s in sources], help="فقط این منابع")
    options.add_argument("--max-ads", type=int, choices=range(1, 21), default=20, metavar="1-20")
    options.add_argument("--delay", type=float, default=3.0, help="فاصله‌ی درخواست‌ها، حداقل ۳ ثانیه")
    options.add_argument("--out", type=Path, default=Path("data/scraped"))
    args = options.parse_args(argv)

    fetcher = Fetcher(delay=max(3.0, args.delay))
    results = []
    for source in sources:
        if args.only and source.key not in args.only:
            continue
        print(f"{source.name} ...", flush=True)
        results.append(collect(source, fetcher, args.max_ads))
        print(f"  {report.OUTCOMES[results[-1]['outcome']]}", flush=True)

    now = datetime.now()
    folder = args.out / now.strftime("%Y%m%d-%H%M%S")
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "results.json").write_text(
        json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    (folder / "report.md").write_text(
        report.build(results, now.strftime("%Y-%m-%d %H:%M")), encoding="utf-8")
    print(f"\nگزارش: {(folder / 'report.md').resolve()}")
    return 0 if any(r["outcome"] == "ok" for r in results) else 1


if __name__ == "__main__":
    sys.exit(main())
