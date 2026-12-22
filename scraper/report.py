"""Builds the Persian Markdown report."""
from collections import Counter

OUTCOMES = {
    "ok": "خوانده شد",
    "thin": "متن کمی داشت؛ شاید با جاوااسکریپت ساخته می‌شود. دستی بررسی کنید",
    "no_ads": "صفحه باز شد ولی آگهی پیدا نشد؛ به معنی صفر آگهی نیست. دستی بررسی کنید",
    "robots_disallowed": "سایت در robots.txt اجازه نداده؛ خوانده نشد",
    "robots_unavailable": "قانون‌های سایت خوانده نشد؛ برای احتیاط رد شد",
    "blocked": "سایت اجازه نداد",
    "http_error": "سایت خطا داد",
    "dns_error": "نشانی پیدا نشد؛ شاید فیلتر، VPN یا دامنه‌ی اشتباه. به معنی تعطیلی نیست",
    "tls_error": "گواهی امنیتی سایت مشکل داشت",
    "timeout": "سایت به‌موقع جواب نداد",
    "network_error": "اتصال برقرار نشد",
    "too_large": "صفحه بیش از حد بزرگ بود",
    "not_text": "صفحه متنی نبود",
}
MANUAL = [
    "از دو مزون یا پیج اجاره: قیمت، مدت، ودیعه، خشکشویی و قانون خسارت را بپرسید",
    "در اینستاگرام ببینید وستارو پیج دارد و آخرین پستش کی بوده",
    "داخل اپ کمدا: کارمزد رسمی و وجود گزینه‌ی اجاره",
]


def cell(text) -> str:
    return " ".join(str(text).split()).replace("|", "/")


def quote_block(text: str) -> str:
    return "\n".join(f"> {line}  " for line in text.split("\n"))


def build(results: list[dict], when: str) -> str:
    out = ["# گزارش خام داده‌ی رقبا", "", f"زمان اجرا: {when}", "",
           "قیمت و نوع آگهی خودکار تشخیص داده شده‌اند. قبل از استفاده، با متن آگهی مقایسه کنید.", "",
           "## وضعیت منابع", "", "| منبع | نتیجه | کد |", "|---|---|---|"]
    for r in results:
        out.append(f"| [{r['name']}]({r['url']}) | {OUTCOMES[r['outcome']]} | {r['status'] or '-'} |")
    for r in results:
        if not r["text"] and not r["ads"]:
            continue
        out += ["", f"## {r['name']}", "", f"**سوال:** {r['question']}", ""]
        if r["has_usernames"]:
            out += ["⚠️ شاید نام کاربری در متن مانده باشد. قبل از فرستادن حذفش کنید.", ""]
        if r["ads"]:
            out += _ads(r["ads"])
        else:
            if r["key_sentences"]:
                out += ["**جمله‌های مهم:**", ""] + [f"- {cell(s)}" for s in r["key_sentences"]] + [""]
            out += ["**متن صفحه:**", "", quote_block(r["text"])]
    out += ["", "## کارهای دستی باقی‌مانده", ""] + [f"- [ ] {task}" for task in MANUAL]
    return "\n".join(out) + "\n"


def _ads(ads: list[dict]) -> list[str]:
    relevant = [a for a in ads if a["relevant"]]
    counts = Counter(a["seller"] for a in relevant)
    unread = sum(a["outcome"] != "ok" for a in relevant)
    out = [f"از {len(ads)} آگهی، {len(relevant)} تا به لباس مجلسی مربوط بود: "
           f"مزون {counts['مزون']}، شخصی {counts['شخصی']}، نامشخص {counts['نامشخص']}."]
    if unread:
        out.append(f"متن کامل {unread} آگهی مربوط خوانده نشد و نوعش فقط از روی عنوان حدس زده شده.")
    out += ["", "| # | عنوان | نوع (حدس) | قیمت‌ها | مربوط؟ |", "|---|---|---|---|---|"]
    for i, a in enumerate(ads, 1):
        out.append(f"| {i} | [{cell(a['title']).translate({91: 40, 93: 41})}]({a['url']}) | {a['seller']} | "
                   f"{cell('، '.join(a['prices'])) or '-'} | {'بله' if a['relevant'] else 'نه'} |")
    for i, a in enumerate(ads, 1):
        if a["relevant"] and a["text"]:
            out += ["", f"### آگهی {i}", "", quote_block(a["text"])]
    return out
