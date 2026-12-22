"""Turns HTML into text, ads, prices and useful sentences."""
import re
from dataclasses import dataclass, field
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
_LETTERS = str.maketrans("يك", "یک")
_BLOCKS = {"p", "div", "br", "li", "ul", "ol", "tr", "td", "section", "article", "header",
           "footer", "h1", "h2", "h3", "h4", "h5", "h6", "table", "blockquote"}
_SKIP = {"script", "style", "noscript", "svg", "template"}

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
_HANDLE = re.compile(r"(?<![\w/])@[A-Za-z0-9_.]{3,}")
_SEP = r"[\s\-‌().]*"
_PHONE = re.compile(
    rf"(?<!\d)(?:(?:\+|00)98{_SEP}|0)(?:9(?:{_SEP}\d){{9}}|[1-8]\d(?:{_SEP}\d){{8}})(?!\d)")
_PRICE = re.compile(r"(\d[\d,٬،./]*)\s*(هزار|میلیون|ملیون)?\s*(?:تومان|تومن|ریال)")
MIN_PRICE = 50_000  # sellers type 1,000 when they do not want to state a price
_TERMS = re.compile("ودیعه|بیعانه|خسارت|خشکشویی|خشک‌شویی|کارت ملی|کارمزد|سفته|ضمانت|اجاره|کرایه")
_RELEVANT = re.compile("مجلسی|لباس شب|نامزدی|عقد|حنابندان|پیراهن|ماکسی")
_SHOP = re.compile("مزون|گالری|بوتیک|فروشگاه|آتلیه|کالکشن|شعبه|همکار|پیج ما|مدل‌های متنوع|تنوع بالا")
_PERSONAL = re.compile(
    "لباس خودم|برای خودم|عروسی خودم|(?:یک|یه|1)[ ‌]?(?:بار|دفعه|شب) (?:پوشید|استفاده|تن)")


def clean(text: str) -> str:
    return text.translate(_DIGITS).translate(_LETTERS)


def redact(text: str) -> str:
    text = _EMAIL.sub("[ایمیل حذف شد]", clean(text))
    text = _PHONE.sub("[شماره حذف شد]", text)
    return _HANDLE.sub("[شناسه حذف شد]", text)


@dataclass
class Document:
    title: str = ""
    text: str = ""
    links: list[tuple[str, str]] = field(default_factory=list)


class _Reader(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.title: list[str] = []
        self.links: list[tuple[str, str]] = []
        self._skip = 0
        self._in_title = False
        self._link: tuple[str, int] | None = None

    def handle_starttag(self, tag, attrs):
        if tag in _SKIP:
            self._skip += 1
        elif tag == "title" and not self._skip:
            self._in_title = True
        elif tag in _BLOCKS:
            self.parts.append("\n")
        elif tag == "a":
            self._close_link()
            self._link = (dict(attrs).get("href") or "", len(self.parts))

    def handle_startendtag(self, tag, attrs):
        if tag not in _SKIP:
            super().handle_startendtag(tag, attrs)

    def handle_endtag(self, tag):
        if tag in _SKIP:
            self._skip = max(0, self._skip - 1)
        elif tag == "title":
            self._in_title = False
        elif tag == "a":
            self._close_link()
        elif tag in _BLOCKS:
            self.parts.append("\n")

    def handle_data(self, data):
        if self._in_title:
            self.title.append(data)
        elif not self._skip:
            self.parts.append(data)

    def _close_link(self):
        if self._link:
            href, start = self._link
            self.links.append((href, _tidy("".join(self.parts[start:]))))
            self._link = None


def _tidy(text: str) -> str:
    lines = (re.sub(r"[ \t\r\f\v\xa0]+", " ", line).strip() for line in text.split("\n"))
    return "\n".join(line for line in lines if line)


def read(html: str) -> Document:
    reader = _Reader()
    reader.feed(html)
    reader.close()
    return Document(_tidy("".join(reader.title)), _tidy("".join(reader.parts)), reader.links)


def ad_links(document: Document, page_url: str, limit: int) -> list[tuple[str, str]]:
    """Unique (url, card text) pairs for same-site links shaped like /v/..."""
    found: dict[str, str] = {}
    host = urlsplit(page_url).netloc
    for href, text in document.links:
        try:
            parts = urlsplit(urljoin(page_url, href))
        except ValueError:
            continue
        if parts.netloc == host and parts.path.startswith("/v/"):
            url = f"{parts.scheme}://{parts.netloc}{parts.path}"
            found[url] = found.get(url) or text
    return list(found.items())[:limit]


def ad_body(text: str) -> str:
    """The seller's own description, without the site's menus around it.

    Menus contain words such as "وسایل شخصی" that would mislead seller_type.
    """
    lines = text.split("\n")
    if "توضیحات" not in lines:
        return ""
    body = lines[lines.index("توضیحات") + 1:]
    for i, line in enumerate(body):
        if line.startswith(("یادداشت تنها", "گزارش آگهی", "تصویر 1 از")):
            return "\n".join(body[:i])
    return "\n".join(body)


def prices(text: str) -> list[str]:
    found = []
    for match in _PRICE.finditer(clean(text)):
        number = re.sub(r"\D", "", match[1])
        if match[2] or int(number) >= MIN_PRICE:
            found.append(match.group().strip())
    return list(dict.fromkeys(found))[:5]


def key_sentences(text: str, limit: int = 12) -> list[str]:
    lines = [line for line in clean(text).split("\n") if _TERMS.search(line)]
    return [line[:300] for line in dict.fromkeys(lines)][:limit]


def is_relevant(text: str) -> bool:
    return bool(_RELEVANT.search(clean(text)))


def seller_type(text: str) -> str:
    text = clean(text)
    shop, personal = bool(_SHOP.search(text)), bool(_PERSONAL.search(text))
    if shop == personal:
        return "نامشخص"
    return "مزون" if shop else "شخصی"
