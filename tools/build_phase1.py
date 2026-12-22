"""Zip the phase 1 deliverables, and also join them into one Markdown report.

Run from the project root: python3 tools/build_phase1.py
"""
import csv
import re
import zipfile
from pathlib import Path

DOCS = Path("docs/phase-1")
OUT = Path("dist")
# The order is the brief's. Each file is one graded deliverable.
PARTS = [
    "01-problem-card-and-assumptions.md",
    "02-interview-reports.md",
    "03-interview-findings.md",
    "04-evidence-and-noise.md",
    "05-second-test-report.md",
    "06-alternatives-analysis.md",
    "07-market-and-revenue-model.md",
    "08-decision-and-product-statement.md",
]
PERSIAN_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
UNFINISHED = re.compile(r"`[^`\n]*__[^`\n]*`|`(?:ثبت|دیده) نشده`|- \[ \]")


def prepare(text: str, prefix: str) -> str:
    """Demote headings and keep each file's numbered links separate."""
    text = re.sub(r"^(#+ )", r"#\1", text, flags=re.M)
    text = re.sub(r"\]\[(\d+)\]", rf"][{prefix}-\1]", text)
    text = re.sub(r"^\[(\d+)\]:", rf"[{prefix}-\1]:", text, flags=re.M)
    for name in PARTS:
        text = text.replace(f"`{name}`", f"بخش {name[1].translate(PERSIAN_DIGITS)}")
    return text


def raw_test_data(path: Path) -> str:
    with path.open(encoding="utf-8-sig", newline="") as handle:
        header, *rows = list(csv.reader(handle))
    lines = [header, ["---"] * len(header), *rows]
    return "\n### داده‌ی خام تست دوم\n\n" + "\n".join(f"| {' | '.join(row)} |" for row in lines) + "\n"


def build() -> str:
    parts = ["# گزارش فاز ۱: پلتفرم اجاره‌ی لباس مجلسی\n"]
    for name in PARTS:
        text = prepare((DOCS / name).read_text(encoding="utf-8"), name[:2])
        if name.startswith("05"):
            text += raw_test_data(DOCS / "data/second-test.csv")
        parts.append(text.strip() + "\n")
    return "\n---\n\n".join(parts)


if __name__ == "__main__":
    report = build()
    OUT.mkdir(exist_ok=True)
    (OUT / "phase-1-report.md").write_text(report, encoding="utf-8")
    with zipfile.ZipFile(OUT / "phase-1.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        for name in PARTS:
            archive.write(DOCS / name, name)
        archive.write(DOCS / "data/second-test.csv", "data/second-test.csv")
    print(f"Wrote {OUT / 'phase-1-report.md'} and {OUT / 'phase-1.zip'}")
    for number, line in enumerate(report.split("\n"), 1):
        if UNFINISHED.search(line):
            print(f"  unfinished, line {number}: {line[:90]}")
