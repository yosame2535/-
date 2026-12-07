"""Automated verification tests for scraper.py and server.py."""

import io
import json
import unittest
from pathlib import Path
from unittest.mock import patch

from scraper import (
    parse_counts_from_html_or_text,
    parse_counts_from_lines,
    parse_pool_from_html_or_json,
    parse_pool_from_text,
    scrape_pool_from_url,
)
from server import PUBLIC_DIR, KujiHandler

SAMPLE_HTML_CARDS = """<!DOCTYPE html>
<html>
<head>
  <meta property="og:title" content="一番くじ テスト作品｜一番くじ倶楽部" />
  <title>一番くじ テスト作品</title>
</head>
<body>
  <div class="prize-list">
    <div class="prize-card">
      <img data-src="/img/a.jpg" />
      <h3>A賞 勇者フィギュア</h3>
      <p>数量：2</p>
    </div>
    <div class="prize-card">
      <img src="/img/b.jpg" />
      <h3>B賞 魔法使いフィギュア</h3>
      <p>数量：3</p>
    </div>
    <div class="prize-card">
      <img src="/img/c.jpg" />
      <h3>C賞 アクリルスタンド</h3>
      <p>数量：15</p>
    </div>
    <div class="prize-card">
      <img src="/img/last.jpg" />
      <h3>ラストワン賞 覚醒勇者 Ver.</h3>
    </div>
    <div class="prize-card">
      <h3>ダブルチャンスキャンペーン 勇者特別版</h3>
    </div>
  </div>
</body>
</html>
"""

SAMPLE_HTML_ARTICLE = """<!DOCTYPE html>
<html>
<head><title>玩具人開箱 一番賞 幻想大冒險</title></head>
<body>
  <article>
    <p>A賞 火焰巨龍模型</p>
    <p><img src="https://example.com/dragon.png" /></p>
    <p>B賞 冰霜精靈公仔</p>
    <p><img src="https://example.com/elf.png" /></p>
    <p>C賞 造型馬克杯</p>
    <p>最後賞 黃金巨龍</p>
  </article>
</body>
</html>
"""

SAMPLE_JSON_POOL = json.dumps({
    "title": "JSON測試卡池",
    "prizes": [
        {"rank": "A賞", "name": "測試A", "count": 2, "image": "/img/a.png"},
        {"rank": "B賞", "name": "測試B", "count": 5, "image": "/img/b.png"},
        {"rank": "Last One賞", "name": "測試最後賞", "isLastOne": True},
    ],
})


def _invoke_handler(method: str, path: str, body: dict | None = None):
    raw_body = json.dumps(body).encode("utf-8") if body is not None else b""

    class DummySocket:
        def __init__(self):
            self.output = io.BytesIO()

        def makefile(self, mode, *args, **kwargs):
            if "r" in mode:
                req = f"{method} {path} HTTP/1.1\r\nHost: localhost\r\n"
                if raw_body:
                    req += f"Content-Type: application/json\r\nContent-Length: {len(raw_body)}\r\n"
                req += "\r\n"
                return io.BytesIO(req.encode("utf-8") + raw_body)
            return self.output

        def sendall(self, data):
            self.output.write(data)

    sock = DummySocket()
    KujiHandler(sock, ("127.0.0.1", 12345), None)
    raw_resp = sock.output.getvalue()
    header_bytes, _, body_bytes = raw_resp.partition(b"\r\n\r\n")
    status_line = header_bytes.decode("latin-1").splitlines()[0]
    status_code = int(status_line.split()[1])
    return status_code, header_bytes.decode("latin-1"), body_bytes


class KujiTests(unittest.TestCase):
    def test_parse_text_pool(self):
        pool = parse_pool_from_text(
            "A賞 悟空 x2\nB賞 達爾 x3\nC賞 毛巾\n最後賞 神龍",
            title="七龍珠測試",
        )
        self.assertEqual(pool["title"], "七龍珠測試")
        ranks = [p["rank"] for p in pool["prizes"]]
        self.assertEqual(ranks, ["A賞", "B賞", "C賞", "Last One賞"])
        self.assertEqual(pool["prizes"][0]["count"], 2)
        self.assertEqual(pool["prizes"][1]["count"], 3)
        self.assertTrue(pool["prizes"][3]["isLastOne"])

    def test_last_one_variants(self):
        for variant in ("ラスト賞 限定公仔", "最終回賞 特別版", "LAST賞 黃金版"):
            pool = parse_pool_from_text(f"A賞 主角 x2\n{variant}")
            self.assertEqual(len(pool["prizes"]), 2)
            self.assertTrue(pool["prizes"][1]["isLastOne"])
            self.assertEqual(pool["prizes"][1]["rank"], "Last One賞")

    def test_scrape_cards_html(self):
        with patch("scraper.fetch_url_bytes", return_value=(SAMPLE_HTML_CARDS.encode("utf-8"), "text/html; charset=utf-8", "https://1kuji.com/products/test")):
            pool = scrape_pool_from_url("https://1kuji.com/products/test")
        self.assertEqual(pool["title"], "一番くじ テスト作品")
        ranks = [p["rank"] for p in pool["prizes"]]
        self.assertEqual(ranks, ["A賞", "B賞", "C賞", "Last One賞"])
        self.assertEqual(pool["prizes"][0]["count"], 2)
        self.assertEqual(pool["prizes"][0]["image"], "https://1kuji.com/img/a.jpg")
        self.assertFalse(pool["countsEstimated"])

    def test_scrape_article_html_estimates_80(self):
        pool = parse_pool_from_html_or_json(SAMPLE_HTML_ARTICLE, url="https://example.com/news")
        ranks = [p["rank"] for p in pool["prizes"]]
        self.assertEqual(ranks, ["A賞", "B賞", "C賞", "Last One賞"])
        self.assertTrue(pool["countsEstimated"])
        regular_sum = sum(p["count"] for p in pool["prizes"] if not p["isLastOne"])
        self.assertEqual(regular_sum, 80)

    def test_scrape_json_pool(self):
        pool = parse_pool_from_html_or_json(SAMPLE_JSON_POOL, url="https://example.com/pool.json", content_type="application/json")
        self.assertEqual(pool["title"], "JSON測試卡池")
        self.assertEqual(len(pool["prizes"]), 3)
        self.assertEqual(pool["prizes"][0]["image"], "https://example.com/img/a.png")

    def test_static_files_exist(self):
        for fname in ("index.html", "styles.css", "app.js", "kuji3d.js", "audio.js"):
            self.assertTrue((PUBLIC_DIR / fname).is_file(), f"Missing {fname}")

    def test_handler_routes(self):
        code, _, body = _invoke_handler("GET", "/api/health")
        self.assertEqual(code, 200)
        self.assertTrue(json.loads(body)["ok"])

        code, _, body = _invoke_handler("GET", "/")
        self.assertEqual(code, 200)
        self.assertIn(b"Ichiban Kuji", body)

        code, _, body = _invoke_handler("POST", "/api/parse-text", {"title": "文字測試", "text": "A賞 大獎 x1\nB賞 小獎 x4"})
        self.assertEqual(code, 200)
        res = json.loads(body)
        self.assertTrue(res["ok"])
        self.assertEqual(len(res["pool"]["prizes"]), 2)

        with patch("scraper.fetch_url_bytes", return_value=(SAMPLE_HTML_CARDS.encode("utf-8"), "text/html", "https://1kuji.com/products/test")):
            code, _, body = _invoke_handler("POST", "/api/fetch-pool", {"url": "https://1kuji.com/products/test"})
        self.assertEqual(code, 200)
        res = json.loads(body)
        self.assertTrue(res["ok"])
        self.assertEqual(len(res["pool"]["prizes"]), 4)

        shop_html = "<div><p>A賞 0/2</p><p>B賞 剩餘 1 / 3</p><p>C賞 3/5</p><p>D賞 總數：10</p><p>特別賞獎項 換丸葉幣 餘量</p><p>最後賞</p></div>"
        with patch("scraper.fetch_url_bytes", return_value=(shop_html.encode("utf-8"), "text/html", "https://shop.example/kuji")):
            code, _, body = _invoke_handler("POST", "/api/sync-counts-url", {"url": "https://shop.example/kuji"})
        self.assertEqual(code, 200)
        res = json.loads(body)
        self.assertTrue(res["ok"])
        counts_by_rank = {c["rank"]: c["count"] for c in res["counts"]}
        self.assertEqual(counts_by_rank["A賞"], 2)
        self.assertEqual(counts_by_rank["B賞"], 3)
        self.assertEqual(counts_by_rank["C賞"], 5)
        self.assertEqual(counts_by_rank["D賞"], 10)
        self.assertEqual(counts_by_rank["Last One賞"], 1)
        self.assertNotIn("SP賞", counts_by_rank)

        # Dual URL import: content from URL 1 + total counts from URL 2 (does not add phantom empty prizes)
        def fake_fetch(url, *args, **kwargs):
            if "article" in url:
                return (SAMPLE_HTML_ARTICLE.encode("utf-8"), "text/html", url)
            return (shop_html.encode("utf-8"), "text/html", url)

        with patch("scraper.fetch_url_bytes", side_effect=fake_fetch):
            code, _, body = _invoke_handler(
                "POST",
                "/api/fetch-pool-dual",
                {"contentUrl": "https://news.example/article", "countsUrl": "https://shop.example/kuji"},
            )
        self.assertEqual(code, 200)
        res = json.loads(body)
        self.assertTrue(res["ok"])
        self.assertFalse(res["pool"]["countsEstimated"])
        by_rank = {p["rank"]: p["count"] for p in res["pool"]["prizes"]}
        self.assertEqual(by_rank["A賞"], 2)
        self.assertEqual(by_rank["B賞"], 3)
        self.assertEqual(by_rank["C賞"], 5)
        self.assertNotIn("D賞", by_rank)
        self.assertNotIn("SP賞", by_rank)

    def test_parse_counts_from_noisy_ocr_lines(self):
        lines = [
            "AA 1 / 2",
            "B* 0 / 3",
            "C賞 壓克力立牌",
            "0/6",
            "D賞 2/80",
            "E賞 總數 12",
            "最後賞 黃金神龍",
        ]
        counts = parse_counts_from_lines(lines)
        by_rank = {c["rank"]: c["count"] for c in counts}
        self.assertEqual(by_rank, {"A賞": 2, "B賞": 3, "C賞": 6, "D賞": 2, "E賞": 12, "Last One賞": 1})

    def test_ocr_counts_endpoint_with_mocked_ocr(self):
        with patch("server.ocr_counts_from_image_bytes", return_value={"rawText": "A賞 1/2", "counts": [{"rank": "A賞", "count": 1, "isLastOne": False}]}):
            code, _, body = _invoke_handler("POST", "/api/ocr-counts", {"imageBase64": "data:image/png;base64,iVBORw0KGgo="})
        self.assertEqual(code, 200)
        res = json.loads(body)
        self.assertTrue(res["ok"])
        self.assertEqual(res["counts"][0]["count"], 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
