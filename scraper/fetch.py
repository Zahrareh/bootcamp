"""Polite page fetching. Every failure becomes a named outcome, never an exception."""
import http.client
import socket
import ssl
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from urllib.parse import quote, urljoin, urlsplit

from .robots import Robots

AGENT = "bootcamp-research"
USER_AGENT = f"Mozilla/5.0 (compatible; {AGENT}/1.0)"
MAX_BYTES = 5_000_000
MAX_REDIRECTS = 5


@dataclass
class Page:
    url: str
    outcome: str
    html: str = ""
    status: int | None = None
    detail: str = ""


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Fetcher:
    def __init__(self, delay: float = 3.0, timeout: float = 25.0):
        self.delay, self.timeout = delay, timeout
        self._robots: dict[str, Robots | None] = {}
        self._last: dict[str, float] = {}
        self._opener = urllib.request.build_opener(_NoRedirect)

    def get(self, url: str) -> Page:
        url = quote(url, safe="%/:?#[]@!$&'()*+,;=~")
        for _ in range(MAX_REDIRECTS + 1):
            parts = urlsplit(url)
            if parts.scheme not in ("http", "https"):
                return Page(url, "network_error", detail="unsupported address")
            origin = f"{parts.scheme}://{parts.netloc}"
            if origin not in self._robots:
                rules, failure = self._load_robots(origin)
                if failure:
                    return Page(url, failure.outcome, status=failure.status, detail=failure.detail)
                self._robots[origin] = rules
            path = (parts.path or "/") + (f"?{parts.query}" if parts.query else "")
            if not self._robots[origin].allows(path):
                return Page(url, "robots_disallowed")
            page = self._request(url, origin)
            if page.outcome != "redirect":
                return page
            url = page.detail
        return Page(url, "network_error", detail="too many redirects")

    def _load_robots(self, origin: str) -> tuple[Robots | None, Page | None]:
        url = f"{origin}/robots.txt"
        for _ in range(MAX_REDIRECTS + 1):
            page = self._request(url, origin)
            if page.outcome != "redirect":
                break
            url = page.detail
        if page.outcome == "ok":
            # Some sites answer with their home page instead of a rules file.
            is_html = page.html.lstrip()[:1] == "<"
            return Robots("" if is_html else page.html, AGENT), None
        if page.status and 400 <= page.status < 500 and page.status not in (401, 403, 429):
            return Robots("", AGENT), None  # no rules file: allowed
        if page.status or page.outcome == "redirect":
            page.outcome = "robots_unavailable"
        return None, page

    def _request(self, url: str, origin: str) -> Page:
        rules = self._robots.get(origin)
        gap = max(self.delay, rules.crawl_delay if rules else 0)
        if origin in self._last:
            time.sleep(max(0.0, self._last[origin] + gap - time.monotonic()))
        request = urllib.request.Request(url, headers={
            "User-Agent": USER_AGENT, "Accept": "text/html,text/plain;q=0.9",
            "Accept-Language": "fa,en;q=0.5"})
        try:
            with self._opener.open(request, timeout=self.timeout) as response:
                kind = response.headers.get_content_type()
                if not kind.startswith("text/") and kind != "application/xhtml+xml":
                    return Page(url, "not_text", status=response.status, detail=kind)
                body = response.read(MAX_BYTES + 1)
                if len(body) > MAX_BYTES:
                    return Page(url, "too_large", status=response.status)
                charset = response.headers.get_content_charset() or "utf-8"
                try:
                    text = body.decode(charset, "replace")
                except LookupError:
                    text = body.decode("utf-8", "replace")
                return Page(url, "ok", text, response.status)
        except urllib.error.HTTPError as error:
            with error:
                target = error.headers.get("Location")
            if error.code in (301, 302, 303, 307, 308) and target:
                target = quote(urljoin(url, target), safe="%/:?#[]@!$&'()*+,;=~")
                return Page(url, "redirect", status=error.code, detail=target)
            outcome = "blocked" if error.code in (401, 403, 429) else "http_error"
            return Page(url, outcome, status=error.code)
        except (OSError, http.client.HTTPException, ValueError) as error:
            reason = getattr(error, "reason", error)
            for kind, outcome in ((socket.gaierror, "dns_error"), (ssl.SSLError, "tls_error"),
                                  (TimeoutError, "timeout")):
                if isinstance(reason, kind):
                    return Page(url, outcome, detail=str(reason))
            return Page(url, "network_error", detail=str(reason))
        finally:
            self._last[origin] = time.monotonic()
