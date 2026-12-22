import json
import os
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest import mock

from scraper import __main__ as app
from scraper import parse
from scraper.fetch import Fetcher
from scraper.robots import Robots
from scraper.sources import Source

LONG = "<p>گزارش اجاره لباس با ودیعه</p>" + "<p>متن</p>" * 100
PAGES = {
    "/robots.txt": (200, "User-agent: *\nDisallow: /private\nDisallow: /*secret$"),
    "/list": (200, """<a href="/v/one"><h2>اجاره لباس مجلسی مزون</h2><div>۸۰۰ هزار تومان</div></a>
        <a href="/v/one?x=1">تکراری</a><a href="/v/two"><h2>لباس مجلسی</h2></a>
        <a href="/v/gone"><h2>کت مردانه</h2></a><a href="https://other.test/v/x">بیرونی</a>"""),
    "/v/one": (200, "<title>لباس</title><p>وسایل شخصی</p><p>توضیحات</p><p>مزون نمونه، تماس ۰۹۱۲۳۴۵۶۷۸۹</p><p>گزارش آگهی</p>"),
    "/v/two": (200, "<p>۱,۲۰۰,۰۰۰ تومان</p><p>توضیحات</p><p>فقط یک بار پوشیده شده.</p>"),
    "/empty": (200, "<div>بدون آگهی</div>"),
    "/article": (200, LONG),
    "/thin": (200, "<script>app()</script><div>صبر کنید</div>"),
    "/denied": (403, ""),
    "/private/page": (200, LONG),
    "/to-private": (302, "/private/page"),
    "/loop": (302, "/loop"),
}


class Handler(BaseHTTPRequestHandler):
    seen: list[str] = []

    def do_GET(self):
        self.seen.append(self.path)
        status, body = PAGES.get(self.path, (404, ""))
        self.send_response(status)
        if status == 302:
            self.send_header("Location", body)
            body = ""
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(body.encode())

    def log_message(self, *args):
        pass


class ServerCase(unittest.TestCase):
    def setUp(self):
        Handler.seen = []
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"
        env = mock.patch.dict(os.environ, {"no_proxy": "127.0.0.1", "NO_PROXY": "127.0.0.1"})
        env.start()
        self.addCleanup(env.stop)
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def source(self, path, **options):
        return Source(path.strip("/"), path, self.base + path, "?", **options)

    def test_disallowed_page_is_never_requested(self):
        fetcher = Fetcher(delay=0)
        for path in ("/private/page", "/to-private", "/a/secret"):
            self.assertEqual(fetcher.get(self.base + path).outcome, "robots_disallowed")
        self.assertNotIn("/private/page", Handler.seen)
        self.assertNotIn("/a/secret", Handler.seen)

    def test_failures_are_named(self):
        fetcher = Fetcher(delay=0)
        self.assertEqual(fetcher.get(self.base + "/denied").outcome, "blocked")
        self.assertEqual(fetcher.get(self.base + "/nothing").outcome, "http_error")
        self.assertEqual(fetcher.get(self.base + "/loop").outcome, "network_error")

    def test_unreadable_robots_skips_site(self):
        for status in (403, 500):
            with mock.patch.dict(PAGES, {"/robots.txt": (status, "")}):
                page = Fetcher(delay=0).get(self.base + "/article")
                self.assertEqual(page.outcome, "robots_unavailable")
        self.assertNotIn("/article", Handler.seen)

    def test_missing_robots_allows(self):
        with mock.patch.dict(PAGES, {"/robots.txt": (404, "")}):
            self.assertEqual(Fetcher(delay=0).get(self.base + "/article").outcome, "ok")

    def test_waits_between_requests(self):
        with mock.patch("scraper.fetch.time.sleep") as sleep:
            Fetcher(delay=3).get(self.base + "/article")
        self.assertGreater(sleep.call_args.args[0], 2.5)

    def test_listing(self):
        result = app.collect(self.source("/list", listing=True), Fetcher(delay=0), 20)
        one, two, gone = result["ads"]
        self.assertEqual((one["seller"], one["prices"]), ("مزون", ["800 هزار تومان"]))
        self.assertEqual((two["seller"], two["prices"]), ("شخصی", ["1,200,000 تومان"]))
        self.assertEqual((gone["outcome"], gone["relevant"]), ("http_error", False))

    def test_full_run_survives_failures_and_hides_phone(self):
        sources = [self.source("/denied"), self.source("/empty", listing=True), self.source("/thin"),
                   self.source("/list", listing=True), self.source("/article")]
        with tempfile.TemporaryDirectory() as folder, mock.patch("scraper.fetch.time.sleep"), \
                mock.patch("builtins.print"):
            self.assertEqual(app.main(["--out", folder], sources), 0)
            run = next(Path(folder).iterdir())
            results = json.loads((run / "results.json").read_text("utf-8"))
            report = (run / "report.md").read_text("utf-8")
        self.assertEqual([r["outcome"] for r in results], ["blocked", "no_ads", "thin", "ok", "ok"])
        self.assertIn("مزون 1، شخصی 1، نامشخص 0", report)
        self.assertNotIn("9123456789", report + json.dumps(results))


class ParseTest(unittest.TestCase):
    def test_redacts_contacts_but_keeps_prices(self):
        for phone in ("09123456789", "۰۹۱۲ ۳۴۵ ۶۷۸۹", "+98 912 345 6789", "021-88776655", "0912-345-67-89"):
            self.assertEqual(parse.redact(phone), "[شماره حذف شد]")
        self.assertEqual(parse.redact("a@b.com @my_shop"), "[ایمیل حذف شد] [شناسه حذف شد]")
        self.assertEqual(parse.redact("۵,۰۰۰,۰۰۰ تومان"), "5,000,000 تومان")
        self.assertEqual(parse.redact("800000000 ریال"), "800000000 ریال")

    def test_unclear_seller_is_not_guessed(self):
        self.assertEqual(parse.seller_type("اجاره لباس مجلسی"), "نامشخص")
        self.assertEqual(parse.seller_type("مزون، لباس خودم"), "نامشخص")

    def test_site_menu_is_not_the_ad(self):
        page = "وسایل شخصی\nلباس\nتوضیحات\nاجاره لباس\nگزارش آگهی\nفروشگاه"
        self.assertEqual(parse.ad_body(page), "اجاره لباس")
        self.assertEqual(parse.ad_body("وسایل شخصی"), "")
        self.assertEqual(parse.seller_type("وسایل شخصی"), "نامشخص")

    def test_placeholder_prices_are_dropped(self):
        self.assertEqual(parse.prices("۱,۰۰۰ تومان، ۱ تومن، ۵ میلیون تومان"), ["5 میلیون تومان"])

    def test_skips_scripts(self):
        self.assertEqual(parse.read("<svg/><script>x</script><p>سلام</p>").text, "سلام")


class RobotsTest(unittest.TestCase):
    def test_longest_rule_and_specific_group(self):
        robots = Robots("User-agent: *\nDisallow: /\n\nUser-agent: me\nDisallow: /a\nAllow: /a/b\nCrawl-delay: 7", "me")
        self.assertFalse(robots.allows("/a/c"))
        self.assertTrue(robots.allows("/a/b/c"))
        self.assertTrue(robots.allows("/z"))
        self.assertEqual(robots.crawl_delay, 7)
        self.assertFalse(Robots("User-agent: *\nDisallow: /", "me").allows("/x"))


if __name__ == "__main__":
    unittest.main()
