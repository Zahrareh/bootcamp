"""Join the phase 1 documents into one Markdown report and zip it.

Run from the project root: python3 tools/build_phase1.py
"""
import csv
import re
import zipfile
from pathlib import Path

DOCS = Path("docs/phase-1")
OUT = Path("dist")
# File and the section name that replaces links to it. The order is the brief's.
PARTS = [
    ("01-problem-and-assumptions.md", "مرحله‌ی ۱"),
    ("03-interview-reports.md", "مرحله‌ی ۲، گزارش مصاحبه‌ها"),
    ("04-interim-findings.md", "مرحله‌ی ۲ و ۳، نتیجه‌ی مصاحبه‌ها"),
    ("07-second-test.md", "مرحله‌ی ۴"),
    ("05-competitors.md", "مرحله‌ی ۵"),
    ("06-market-and-revenue.md", "مرحله‌ی ۶"),
    ("08-decision.md", "مرحله‌ی ۷"),
    ("09-presentation.md", "ارائه"),
]
UNFINISHED = re.compile(r"`[^`\n]*__[^`\n]*`|`(?:ثبت|دیده) نشده`|- \[ \]")


def prepare(text: str, prefix: str) -> str:
    """Demote headings and keep each file's numbered links separate."""
    text = re.sub(r"^(#+ )", r"#\1", text, flags=re.M)
    text = re.sub(r"\]\[(\d+)\]", rf"][{prefix}-\1]", text)
    text = re.sub(r"^\[(\d+)\]:", rf"[{prefix}-\1]:", text, flags=re.M)
    for name, label in PARTS:
        text = text.replace(f"`{name}`", label)
    return text.replace("`02b-owner-interview-guide.md`", "راهنمای مصاحبه با صاحب لباس").replace(
        "`02b`", "راهنمای مصاحبه با صاحب لباس")


def raw_test_data(path: Path) -> str:
    with path.open(encoding="utf-8-sig", newline="") as handle:
        header, *rows = list(csv.reader(handle))
    lines = [header, ["---"] * len(header), *rows]
    return "\n### داده‌ی خام تست دوم\n\n" + "\n".join(f"| {' | '.join(row)} |" for row in lines) + "\n"


def build() -> str:
    parts = ["# گزارش فاز ۱: قرض دادن لباس مجلسی\n"]
    for name, _ in PARTS:
        text = prepare((DOCS / name).read_text(encoding="utf-8"), name[:2])
        if name.startswith("07"):
            text += raw_test_data(DOCS / "data/second-test.csv")
        parts.append(text.strip() + "\n")
    return "\n---\n\n".join(parts)


if __name__ == "__main__":
    report = build()
    OUT.mkdir(exist_ok=True)
    (OUT / "phase-1-report.md").write_text(report, encoding="utf-8")
    with zipfile.ZipFile(OUT / "phase-1.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(OUT / "phase-1-report.md", "phase-1-report.md")
        archive.write(DOCS / "data/second-test.csv", "second-test.csv")
    print(f"Wrote {OUT / 'phase-1-report.md'} and {OUT / 'phase-1.zip'}")
    for number, line in enumerate(report.split("\n"), 1):
        if UNFINISHED.search(line):
            print(f"  unfinished, line {number}: {line[:90]}")
