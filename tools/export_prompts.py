"""Save the messages a person typed in a Claude Code session, unedited.

Run from the project root: python3 tools/export_prompts.py SESSION.jsonl
"""
import json
import sys
from pathlib import Path

OUT = Path("docs/phase-2/prompts.md")
BRIEF_START = "پروژه‌ی گروهی اول: از ایده تا محصول"
BRIEF_END = "فاز دوم بدون فیدبک منتور بررسی نمی‌شه.\n"


def typed_messages(path: str) -> list[str]:
    found = {}
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        entry = json.loads(line)
        if entry.get("type") == "user":
            source, content = entry, entry["message"]["content"]
        elif entry.get("attachment", {}).get("type") == "queued_command":
            source, content = entry["attachment"], entry["attachment"]["prompt"]
        else:
            continue
        if (source.get("origin") or {}).get("kind") != "human":
            continue
        if isinstance(content, list):
            content = "\n".join(part["text"] for part in content if part.get("type") == "text")
        found[entry["uuid"]] = (entry["timestamp"], content)
    return [text for _, text in sorted(found.values())]


if __name__ == "__main__":
    lines = ["# پرامپت‌های تایپ‌شده، به ترتیب و بدون روتوش\n",
             "تنها چیزی که حذف شده متن شرح پروژه‌ی بوت‌کمپ است که در پیام اول کپی شده بود.\n"]
    for number, text in enumerate(typed_messages(sys.argv[1]), 1):
        if text.startswith(BRIEF_START):
            text = "[متن شرح پروژه‌ی بوت‌کمپ]\n" + text.split(BRIEF_END, 1)[1]
        lines.append(f"## {number}\n\n````text\n{text}\n````\n")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {len(lines) - 2} prompts to {OUT}")
