"""URL and text scraper for importing Ichiban Kuji (一番賞) prize pools."""

from __future__ import annotations

import html
import json
import os
import re
import ssl
import subprocess
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)

SKIP_TAGS = {"script", "style", "noscript", "svg", "template"}
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}
BLOCK_TAGS = {
    "div", "section", "article", "li", "tr", "td", "th", "p",
    "h1", "h2", "h3", "h4", "h5", "h6", "dt", "dd", "figcaption",
}

LAST_ONE_RE = re.compile(
    r"(?:ラストワン|ラスト\s*賞|最後一?|最終回?|Last\s*One|LAST\s*[賞獎])\s*[賞獎]?",
    re.IGNORECASE,
)
DOUBLE_CHANCE_RE = re.compile(
    r"(?:ダブルチャンス|Double\s*Chance|雙重中獎)",
    re.IGNORECASE,
)
PRIZE_RANK_RE = re.compile(
    r"(?:^|[\s\u3000【\[「『●◆■★☆・/｜|])"
    r"(ラストワン\s*賞?|ラスト\s*賞|最後一?\s*[賞獎]|最終回?\s*[賞獎]|Last\s*One\s*[賞獎]?|LAST\s*[賞獎]|"
    r"SP\s*[賞獎]|特別\s*[賞獎]|[A-Z]{1,2}\s*[賞獎])"
    r"(?!項|品|別|單|清|一覧)"
    r"(?:$|[\s\u3000】\]」』：:・/｜|\-]|(?<=賞)|(?<=獎))",
    re.IGNORECASE,
)
# Looser inline rank detector for counting how many ranks appear in a container
ANY_RANK_RE = re.compile(
    r"(?:ラストワン\s*賞?|ラスト\s*賞|最後一?\s*[賞獎]|最終回?\s*[賞獎]|Last\s*One\s*[賞獎]?|LAST\s*[賞獎]|"
    r"SP\s*[賞獎]|特別\s*[賞獎]|(?<![A-Za-z])[A-Z]\s*[賞獎])(?!項|品|別|單|清|一覧)",
    re.IGNORECASE,
)


@dataclass
class DomNode:
    tag: str
    attrs: dict[str, str] = field(default_factory=dict)
    children: list["DomNode"] = field(default_factory=list)
    text_parts: list[str] = field(default_factory=list)
    parent: "DomNode | None" = None

    def own_text(self) -> str:
        return " ".join(" ".join(self.text_parts).split())

    def full_text(self) -> str:
        parts: list[str] = []
        if self.text_parts:
            parts.append(" ".join(self.text_parts))
        for child in self.children:
            t = child.full_text()
            if t:
                parts.append(t)
        return " ".join(" ".join(parts).split())

    def iter_nodes(self):
        yield self
        for child in self.children:
            yield from child.iter_nodes()


class TreeBuilder(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root = DomNode(tag="document")
        self.current = self.root
        self.skip_depth = 0
        self.scripts: list[tuple[dict[str, str], str]] = []
        self._in_script = False
        self._script_attrs: dict[str, str] = {}
        self._script_buf: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        attr_dict = {k.lower(): (v or "") for k, v in attrs}
        if tag == "script":
            self._in_script = True
            self._script_attrs = attr_dict
            self._script_buf = []
        if tag in SKIP_TAGS or self.skip_depth > 0:
            if tag not in VOID_TAGS:
                self.skip_depth += 1
            return

        node = DomNode(tag=tag, attrs=attr_dict, parent=self.current)
        self.current.children.append(node)
        if tag not in VOID_TAGS:
            self.current = node

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        if tag in SKIP_TAGS or self.skip_depth > 0:
            return
        attr_dict = {k.lower(): (v or "") for k, v in attrs}
        node = DomNode(tag=tag, attrs=attr_dict, parent=self.current)
        self.current.children.append(node)

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag == "script" and self._in_script:
            self.scripts.append((self._script_attrs, "".join(self._script_buf)))
            self._in_script = False
            self._script_buf = []
        if self.skip_depth > 0:
            self.skip_depth -= 1
            return
        # Unwind to matching tag if found among ancestors
        cursor: DomNode | None = self.current
        while cursor is not None and cursor.tag != "document":
            if cursor.tag == tag:
                self.current = cursor.parent or self.root
                return
            cursor = cursor.parent

    def handle_data(self, data: str) -> None:
        if self._in_script:
            self._script_buf.append(data)
            return
        if self.skip_depth > 0:
            return
        cleaned = data.strip()
        if cleaned:
            self.current.text_parts.append(cleaned)


def _decode_bytes(raw: bytes, content_type: str) -> str:
    m = re.search(r"charset=([\w\-]+)", content_type, re.IGNORECASE)
    if m:
        try:
            return raw.decode(m.group(1).strip("'\""), errors="replace")
        except LookupError:
            pass

    head = raw[:4096].decode("ascii", errors="ignore")
    m_meta = re.search(r"<meta[^>]+charset=['\"]?([\w\-]+)", head, re.IGNORECASE)
    if m_meta:
        try:
            return raw.decode(m_meta.group(1), errors="replace")
        except LookupError:
            pass

    for enc in ("utf-8", "cp932", "shift_jis", "big5", "euc-jp"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def fetch_url_bytes(url: str, timeout: int = 18) -> tuple[bytes, str, str]:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ValueError("僅支援 http:// 或 https:// 網址")

    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": (
                "text/html,application/xhtml+xml,application/xml;q=0.9,"
                "application/json,image/avif,image/webp,image/*,*/*;q=0.8"
            ),
            "Accept-Language": "zh-TW,zh;q=0.9,ja;q=0.8,en;q=0.7",
            "Cache-Control": "no-cache",
        },
    )
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        final_url = resp.geturl()
        content_type = resp.headers.get("Content-Type", "")
        raw = resp.read(12 * 1024 * 1024)  # 12 MB cap
        return raw, content_type, final_url


def _resolve_url(base_url: str, candidate: str) -> str:
    candidate = html.unescape((candidate or "").strip())
    if not candidate or candidate.startswith("data:"):
        return ""
    if candidate.startswith("//"):
        scheme = urllib.parse.urlparse(base_url).scheme or "https"
        return f"{scheme}:{candidate}"
    return urllib.parse.urljoin(base_url, candidate)


def _pick_image_from_node(node: DomNode, base_url: str) -> str:
    candidates: list[str] = []
    for n in node.iter_nodes():
        if n.tag == "img":
            for attr in ("data-src", "data-original", "data-lazy-src", "src"):
                val = n.attrs.get(attr, "").strip()
                if val and not val.startswith("data:image/svg"):
                    candidates.append(val)
                    break
            else:
                srcset = n.attrs.get("srcset", "")
                if srcset:
                    first = srcset.split(",")[0].strip().split(" ")[0]
                    if first:
                        candidates.append(first)
        elif n.tag == "source":
            srcset = n.attrs.get("srcset", "") or n.attrs.get("data-srcset", "")
            if srcset:
                first = srcset.split(",")[0].strip().split(" ")[0]
                if first:
                    candidates.append(first)

    for raw_url in candidates:
        lower = raw_url.lower()
        if any(bad in lower for bad in ("icon", "logo", "spacer", "loading", "blank", "avatar")):
            continue
        resolved = _resolve_url(base_url, raw_url)
        if resolved:
            return resolved
    return _resolve_url(base_url, candidates[0]) if candidates else ""


def _normalize_rank(raw_rank: str) -> tuple[str, bool]:
    s = re.sub(r"\s+", "", raw_rank).upper()
    if LAST_ONE_RE.search(raw_rank):
        return "Last One賞", True
    if s.startswith("SP") or "特別" in s:
        return "SP賞", False
    m = re.match(r"^([A-Z]{1,2})[賞獎]?$", s)
    if m:
        return f"{m.group(1)}賞", False
    return raw_rank.strip(), False


def _extract_count(text: str, allow_zero: bool = False) -> int | None:
    """Extract a prize's TOTAL ticket count (e.g. '1/2' -> 2, '2/80' -> 2)."""
    # 1. Explicit total labels take highest priority
    total_label_pats = [
        r"(?:總數|総数|總計|總張數|總數量|配率)\s*[：:]?\s*(\d{1,3})",
        r"(?:共|計)\s*(\d{1,3})\s*[個張份體枚本組]?",
    ]
    for pat in total_label_pats:
        m = re.search(pat, text)
        if m:
            val = int(m.group(1))
            if 1 <= val <= 100:
                return val

    # 2. Fraction format: 'remaining/total' (e.g. 0/2 -> 2) vs 'prize_total/box_total' (e.g. 2/80 -> 2)
    m_frac = re.search(r"(\d{1,3})\s*/\s*(\d{1,3})\b", text)
    if m_frac:
        numer = int(m_frac.group(1))
        denom = int(m_frac.group(2))
        if denom in (60, 66, 70, 75, 80, 85, 90, 100) and 1 <= numer < denom:
            return numer
        if 1 <= denom <= 100:
            return denom

    # 3. General quantity labels & multipliers
    other_pats = [
        r"(?:數量|数量|本数|張數|獎數)\s*[：:]?\s*(\d{1,3})",
        r"[×xX]\s*(\d{1,2})(?:\s|$|[個張份體枚本])",
        r"(?:残り?|剩餘?|餘)\s*[：:]?\s*(\d{1,3})",
        r"(\d{1,2})\s*[個張份體枚本組]\b",
    ]
    min_val = 0 if allow_zero else 1
    for pat in other_pats:
        m = re.search(pat, text)
        if m:
            val = int(m.group(1))
            if min_val <= val <= 100:
                return val
    return None


def _clean_prize_name(text: str, rank_raw: str) -> str:
    # Remove the matched rank prefix and trailing noise
    idx = text.find(rank_raw)
    after = text[idx + len(rank_raw):] if idx >= 0 else text
    after = re.sub(r"^[\s\u3000【\[「『：:・\-—/]+", "", after)
    # Trim excess specs if separated by long gaps or boilerplate
    after = re.split(r"(?:■全\d+種|全\d+種|サイズ|約\d+cm|數量[：:]|数量[：:]|残り[：:])", after)[0]
    after = re.sub(r"\s+", " ", after).strip(" ・|-：:")
    if len(after) > 90:
        after = after[:87].rstrip() + "..."
    return after or rank_raw


def _extract_meta(root: DomNode, base_url: str) -> dict[str, Any]:
    title = ""
    og_title = ""
    h1_title = ""
    h2_title = ""
    og_image = ""
    for n in root.iter_nodes():
        if n.tag == "meta":
            prop = (n.attrs.get("property") or n.attrs.get("name") or "").lower()
            content = n.attrs.get("content", "").strip()
            if prop == "og:title" and content and not og_title:
                og_title = content
            elif prop in ("og:image", "twitter:image") and content and not og_image:
                og_image = _resolve_url(base_url, content)
        elif n.tag == "title" and not title:
            title = n.full_text()
        elif n.tag == "h1" and not h1_title:
            h1_text = n.full_text()
            if 2 <= len(h1_text) <= 120:
                h1_title = h1_text
        elif n.tag == "h2" and not h2_title:
            h2_text = n.full_text()
            if 4 <= len(h2_text) <= 120 and ("一番" in h2_text or "賞" in h2_text or "くじ" in h2_text):
                h2_title = h2_text

    # Avoid generic site-wide og:title like "一番くじ倶楽部｜BANDAI SPIRITS..."
    if og_title.startswith("一番くじ倶楽部"):
        og_title = ""

    chosen_title = h1_title or og_title or title or h2_title or "匯入的一番賞卡池"
    chosen_title = re.sub(r"\s*[｜|]\s*一番くじ倶楽部.*$", "", chosen_title).strip()

    full_text = root.full_text()
    price = None
    m_jpy = re.search(r"1[回抽]\s*([\d,]+)\s*[円圓元]", full_text)
    if m_jpy:
        price = m_jpy.group(0)
    else:
        m_ntd = re.search(r"(?:NT\$|新台幣|台幣)\s*([\d,]+)", full_text, re.IGNORECASE)
        if m_ntd:
            price = m_ntd.group(0)

    return {
        "title": chosen_title,
        "coverImage": og_image,
        "price": price,
    }


def _extract_from_json_ld_or_next(scripts: list[tuple[dict[str, str], str]], base_url: str) -> list[dict[str, Any]]:
    # Scan embedded JSON blobs if they happen to contain structured prize lists
    prizes: list[dict[str, Any]] = []
    for attrs, body in scripts:
        if not body or len(body) > 2_000_000:
            continue
        if "賞" not in body and "獎" not in body:
            continue
        # Only try JSON parse on application/json or application/ld+json or __NEXT_DATA__
        stype = attrs.get("type", "").lower()
        sid = attrs.get("id", "")
        if stype in ("application/json", "application/ld+json") or sid == "__NEXT_DATA__":
            try:
                data = json.loads(body)
            except Exception:
                continue
            _walk_json_for_prizes(data, prizes, base_url)
    return prizes


def _walk_json_for_prizes(obj: Any, out: list[dict[str, Any]], base_url: str) -> None:
    if isinstance(obj, list):
        for item in obj:
            _walk_json_for_prizes(item, out, base_url)
    elif isinstance(obj, dict):
        # Check if dict looks like a prize item
        title_val = None
        for k in ("rank", "grade", "prizeName", "prize_name", "title", "name"):
            v = obj.get(k)
            if isinstance(v, str) and PRIZE_RANK_RE.search(v):
                title_val = v
                break
        if title_val:
            m = PRIZE_RANK_RE.search(title_val)
            if m and not DOUBLE_CHANCE_RE.search(title_val):
                rank_raw = m.group(1)
                rank, is_last_one = _normalize_rank(rank_raw)
                name_val = obj.get("name") or obj.get("title") or obj.get("prize_name") or title_val
                if not isinstance(name_val, str):
                    name_val = title_val
                name = _clean_prize_name(name_val, rank_raw) if rank_raw in name_val else name_val.strip()
                img = ""
                for ik in ("image", "img", "imageUrl", "image_url", "thumbnail", "photo"):
                    iv = obj.get(ik)
                    if isinstance(iv, str) and iv:
                        img = _resolve_url(base_url, iv)
                        break
                count = None
                for ck in ("count", "quantity", "qty", "stock", "total", "remaining"):
                    cv = obj.get(ck)
                    if isinstance(cv, int) and 1 <= cv <= 100:
                        count = cv
                        break
                out.append({
                    "rank": rank,
                    "name": name,
                    "image": img,
                    "count": 1 if is_last_one else count,
                    "isLastOne": is_last_one,
                })
        for v in obj.values():
            if isinstance(v, (dict, list)):
                _walk_json_for_prizes(v, out, base_url)


def _extract_prizes_dom_cards(root: DomNode, base_url: str) -> list[dict[str, Any]]:
    """Find smallest containers representing individual prize items."""
    prizes: list[dict[str, Any]] = []
    seen_nodes: set[int] = set()

    for node in root.iter_nodes():
        if node.tag not in BLOCK_TAGS:
            continue
        # Skip if an ancestor was already accepted as a prize card
        anc = node.parent
        skip_anc = False
        while anc is not None:
            if id(anc) in seen_nodes:
                skip_anc = True
                break
            anc = anc.parent
        if skip_anc:
            continue

        text = node.full_text()
        if not text or len(text) > 800:
            continue
        if DOUBLE_CHANCE_RE.search(text) and not LAST_ONE_RE.search(text):
            # Only skip if it's purely Double Chance section
            ranks_here = ANY_RANK_RE.findall(text)
            if len(ranks_here) <= 1:
                continue

        # Count distinct ranks inside this container
        matches = list(PRIZE_RANK_RE.finditer(text))
        if not matches:
            continue

        distinct_ranks = {_normalize_rank(m.group(1))[0] for m in matches}
        # Only accept if this container focuses on 1 rank (or wait until children split them)
        if len(distinct_ranks) > 1:
            continue

        # Check if a child element already encapsulates the full rank+image+text better?
        # If this node has an image or is a leaf block, accept it
        img = _pick_image_from_node(node, base_url)
        has_smaller_card = False
        for child in node.children:
            ctext = child.full_text()
            if ctext and PRIZE_RANK_RE.search(ctext) and _pick_image_from_node(child, base_url):
                has_smaller_card = True
                break
        if has_smaller_card:
            continue

        first_match = matches[0]
        rank_raw = first_match.group(1)
        rank, is_last_one = _normalize_rank(rank_raw)
        name = _clean_prize_name(text, rank_raw)
        count = 1 if is_last_one else _extract_count(text)

        # If image isn't inside this node, check immediate parent/sibling if it's a heading
        if not img and node.tag in ("h2", "h3", "h4", "h5", "dt", "p", "strong", "span"):
            if node.parent:
                sibs = node.parent.children
                try:
                    idx = sibs.index(node)
                    for offset in (1, -1, 2):
                        if 0 <= idx + offset < len(sibs):
                            sib_text = sibs[idx + offset].full_text()
                            if PRIZE_RANK_RE.search(sib_text):
                                continue
                            img = _pick_image_from_node(sibs[idx + offset], base_url)
                            if img:
                                break
                except ValueError:
                    pass

        seen_nodes.add(id(node))
        prizes.append({
            "rank": rank,
            "name": name,
            "image": img,
            "count": count,
            "isLastOne": is_last_one,
        })

    return prizes


def _extract_prizes_sequential(root: DomNode, base_url: str) -> list[dict[str, Any]]:
    """Fallback for news articles where headings, paragraphs, and images are flat siblings."""
    stream: list[tuple[str, Any]] = []
    for node in root.iter_nodes():
        if node.tag == "img":
            img = _pick_image_from_node(node, base_url)
            if img:
                stream.append(("img", img))
        elif node.tag in ("p", "h2", "h3", "h4", "h5", "li", "dt", "dd"):
            # Only inspect leaf-ish blocks (no child block of same/similar type with ranks)
            txt = node.full_text()
            if txt and len(txt) <= 300:
                stream.append(("text", txt))

    prizes: list[dict[str, Any]] = []
    for idx, (kind, val) in enumerate(stream):
        if kind != "text":
            continue
        if DOUBLE_CHANCE_RE.search(val):
            continue
        m = PRIZE_RANK_RE.search(val)
        if not m:
            continue
        rank_raw = m.group(1)
        rank, is_last_one = _normalize_rank(rank_raw)
        name = _clean_prize_name(val, rank_raw)
        count = 1 if is_last_one else _extract_count(val)

        # Look ahead/behind up to 3 items before hitting another rank text
        img = ""
        for offset in (1, 2, -1, 3):
            j = idx + offset
            if 0 <= j < len(stream):
                k2, v2 = stream[j]
                if k2 == "text" and PRIZE_RANK_RE.search(v2):
                    if offset > 0:
                        break
                    continue
                if k2 == "img":
                    img = v2
                    break

        prizes.append({
            "rank": rank,
            "name": name,
            "image": img,
            "count": count,
            "isLastOne": is_last_one,
        })
    return prizes


def _dedupe_and_order_prizes(raw_prizes: list[dict[str, Any]]) -> list[dict[str, Any]]:
    by_rank: dict[str, dict[str, Any]] = {}
    order: list[str] = []

    for item in raw_prizes:
        rank = item["rank"]
        if rank not in by_rank:
            by_rank[rank] = dict(item)
            order.append(rank)
        else:
            existing = by_rank[rank]
            # Prefer non-empty image, explicit count, and cleaner/more descriptive name
            if not existing.get("image") and item.get("image"):
                existing["image"] = item["image"]
            if existing.get("count") is None and item.get("count") is not None:
                existing["count"] = item["count"]
            if len(existing.get("name", "")) < 4 and len(item.get("name", "")) >= 4:
                existing["name"] = item["name"]

    def sort_key(r: str) -> tuple[int, str]:
        if r == "Last One賞":
            return (999, r)
        if r == "SP賞":
            return (0, r)
        m = re.match(r"^([A-Z]{1,2})賞$", r)
        if m:
            letters = m.group(1)
            return (1, f"{len(letters):02d}_{letters}")
        return (500, r)

    sorted_ranks = sorted(order, key=sort_key)
    return [by_rank[r] for r in sorted_ranks]


def _estimate_counts(prizes: list[dict[str, Any]], target_total: int = 80) -> tuple[list[dict[str, Any]], bool]:
    regular = [p for p in prizes if not p.get("isLastOne")]
    if not regular:
        return prizes, False

    missing = [p for p in regular if not p.get("count")]
    if not missing:
        return prizes, False

    # Realistic Ichiban Kuji distribution curve for 80 tickets
    existing_sum = sum(p["count"] for p in regular if p.get("count"))
    remaining_target = max(len(missing), target_total - existing_sum)

    # Weight higher for later ranks (G, H, I...) and smaller (1-3) for A, B, C
    n = len(missing)
    if n == 1:
        missing[0]["count"] = remaining_target
    else:
        weights: list[float] = []
        for idx in range(n):
            # Exponentially ramp weights from top prize (1.0) to bottom prizes
            ratio = idx / max(1, n - 1)
            weights.append(1.0 + (ratio ** 1.8) * 14.0)
        w_sum = sum(weights)
        allocated = [max(1, round(remaining_target * (w / w_sum))) for w in weights]
        # Top prize cap at 2 or 3 when estimating 80-ticket box with >= 4 tiers
        if n >= 4 and allocated[0] > 2:
            allocated[0] = 2
        if n >= 5 and allocated[1] > 3:
            allocated[1] = 2
        diff = remaining_target - sum(allocated)
        # Adjust bottom-most tiers to match target_total
        idx = n - 1
        while diff != 0:
            if diff > 0:
                allocated[idx] += 1
                diff -= 1
            elif allocated[idx] > 1:
                allocated[idx] -= 1
                diff += 1
            idx = (idx - 1) % n
            if diff < 0 and all(a <= 1 for a in allocated):
                break
        for p, cnt in zip(missing, allocated):
            p["count"] = cnt

    return prizes, True


def _normalize_external_json(data: Any, url: str) -> dict[str, Any] | None:
    if isinstance(data, dict) and isinstance(data.get("prizes"), list):
        prizes = []
        for idx, p in enumerate(data["prizes"]):
            if not isinstance(p, dict):
                continue
            rank = str(p.get("rank") or f"{chr(65 + idx)}賞")
            is_last = bool(p.get("isLastOne") or LAST_ONE_RE.search(rank))
            count = 1 if is_last else int(p.get("count") or 1)
            prizes.append({
                "rank": rank,
                "name": str(p.get("name") or rank),
                "image": _resolve_url(url, str(p.get("image") or "")),
                "count": count,
                "isLastOne": is_last,
            })
        if prizes:
            return {
                "title": str(data.get("title") or "JSON 匯入卡池"),
                "sourceUrl": url,
                "coverImage": _resolve_url(url, str(data.get("coverImage") or "")),
                "price": data.get("price"),
                "prizes": prizes,
                "countsEstimated": False,
            }
    return None


def parse_pool_from_html_or_json(text: str, url: str = "", content_type: str = "") -> dict[str, Any]:
    if "json" in content_type.lower() or text.lstrip().startswith(("{", "[")):
        try:
            parsed_json = json.loads(text)
            normalized = _normalize_external_json(parsed_json, url)
            if normalized:
                return normalized
        except Exception:
            pass

    parser = TreeBuilder()
    parser.feed(text)
    parser.close()

    meta = _extract_meta(parser.root, url)
    json_prizes = _extract_from_json_ld_or_next(parser.scripts, url)
    dom_prizes = _extract_prizes_dom_cards(parser.root, url)
    seq_prizes = _extract_prizes_sequential(parser.root, url) if len(dom_prizes) < 2 else []

    combined = dom_prizes if len(dom_prizes) >= len(json_prizes) else json_prizes
    if len(seq_prizes) > len(combined):
        combined = seq_prizes
    elif json_prizes and combined is dom_prizes:
        combined = dom_prizes + json_prizes

    prizes = _dedupe_and_order_prizes(combined)
    if not prizes:
        raise ValueError(
            "無法從此網頁自動辨識出一番賞獎項（可能是動態 JS 載入頁面或網站阻擋爬蟲）。"
            "您可以改用支援的賞品頁網址（如 1kuji.com / 新聞介紹頁），或使用「貼上文字匯入」功能！"
        )

    prizes, estimated = _estimate_counts(prizes)
    return {
        "title": meta["title"],
        "sourceUrl": url,
        "coverImage": meta["coverImage"],
        "price": meta["price"],
        "prizes": prizes,
        "countsEstimated": estimated,
    }


def scrape_pool_from_url(url: str) -> dict[str, Any]:
    raw, content_type, final_url = fetch_url_bytes(url)
    text = _decode_bytes(raw, content_type)
    return parse_pool_from_html_or_json(text, url=final_url, content_type=content_type)


def parse_pool_from_text(raw_text: str, title: str = "文字匯入卡池") -> dict[str, Any]:
    """Parse pasted prize list lines like 'A賞 孫悟空 x2' or '最後賞 神龍'."""
    prizes: list[dict[str, Any]] = []
    for line in raw_text.splitlines():
        line = line.strip()
        if not line or DOUBLE_CHANCE_RE.search(line):
            continue
        m = PRIZE_RANK_RE.search(line)
        if not m:
            continue
        rank_raw = m.group(1)
        rank, is_last_one = _normalize_rank(rank_raw)
        name = _clean_prize_name(line, rank_raw)
        count = 1 if is_last_one else _extract_count(line)
        prizes.append({
            "rank": rank,
            "name": name,
            "image": "",
            "count": count,
            "isLastOne": is_last_one,
        })

    prizes = _dedupe_and_order_prizes(prizes)
    if not prizes:
        raise ValueError("未能從輸入文字中解析出「A賞 / B賞 / 最後賞」等獎項格式。")
    prizes, estimated = _estimate_counts(prizes)
    return {
        "title": title.strip() or "文字匯入卡池",
        "sourceUrl": "",
        "coverImage": "",
        "price": None,
        "prizes": prizes,
        "countsEstimated": estimated,
    }


OCR_RANK_LINE_RE = re.compile(
    r"(?:^|[\s\u3000【\[「『●◆■★☆・/｜|])"
    r"(ラストワン\s*賞?|ラスト\s*賞|最後一?\s*[賞獎]|最終回?\s*[賞獎]|Last\s*One\s*[賞獎]?|LAST\s*[賞獎]|"
    r"SP\s*[賞獎]|特別\s*[賞獎]|[A-Z]{1,2}\s*[賞獎\*]?)"
    r"(?:$|[\s\u3000】\]」』：:・/｜|\-0-9])",
    re.IGNORECASE,
)


def parse_counts_from_lines(lines: list[str]) -> list[dict[str, Any]]:
    """Extract per-rank remaining counts from noisy OCR or scraped lines."""
    results: dict[str, dict[str, Any]] = {}
    order: list[str] = []

    cleaned_lines = [" ".join(ln.split()) for ln in lines if ln and ln.strip()]
    for idx, line in enumerate(cleaned_lines):
        if DOUBLE_CHANCE_RE.search(line):
            continue
        if re.search(r"(?:特別賞獎項|賞品一覧|餘量|剩餘量|商品名稱)", line) and not re.search(r"\d+\s*/\s*\d+", line):
            continue

        # Check strict rank first, then OCR-tolerant rank (e.g. 'A 2/2' or 'B* 剩1張')
        m = PRIZE_RANK_RE.search(line) or OCR_RANK_LINE_RE.search(line)
        if not m:
            continue

        rank_raw = m.group(1).replace("*", "")
        # Windows OCR sometimes reads 'A賞' as 'AA'
        m_dup = re.fullmatch(r"([A-Z])\1", rank_raw.strip(), re.IGNORECASE)
        if m_dup:
            rank_raw = m_dup.group(1)
        # Avoid matching stray single letters inside English words unless followed by count/賞
        if re.fullmatch(r"[A-Za-z]{1,2}", rank_raw.strip()):
            after = line[m.end(1):]
            if not re.search(r"^\s*(?:[\d/×xX剩餘残完售]|$)", after):
                continue

        rank, is_last_one = _normalize_rank(rank_raw)
        count = _extract_count(line, allow_zero=True)

        # Look at trailing number on the same line (e.g. "A賞 悟空 2")
        if count is None:
            after = line[m.end(1):]
            m_num = re.search(r"(?:^|\s)(\d{1,2})\s*(?:張|個|份|本|枚)?\s*$", after)
            if m_num:
                val = int(m_num.group(1))
                if 0 <= val <= 100:
                    count = val

        # Look at the immediate next line if this line only had rank + title
        if count is None and idx + 1 < len(cleaned_lines):
            nxt = cleaned_lines[idx + 1]
            if not PRIZE_RANK_RE.search(nxt):
                count = _extract_count(nxt, allow_zero=True)
                if count is None:
                    m_nxt = re.match(r"^\s*(\d{1,2})\s*(?:張|個|份)?\s*$", nxt)
                    if m_nxt:
                        count = int(m_nxt.group(1))

        if is_last_one:
            count = 1

        if count is None and not is_last_one:
            continue

        if rank not in results:
            results[rank] = {
                "rank": rank,
                "count": count if count is not None else 1,
                "isLastOne": is_last_one,
                "rawLine": line,
            }
            order.append(rank)

    return [results[r] for r in order]


def parse_counts_from_html_or_text(text: str, url: str = "", content_type: str = "") -> list[dict[str, Any]]:
    """Extract actual remaining prize counts (including 0) from a second URL."""
    if "json" in content_type.lower() or text.lstrip().startswith(("{", "[")):
        try:
            parsed = json.loads(text)
            normalized = _normalize_external_json(parsed, url)
            if normalized:
                return [
                    {
                        "rank": p["rank"],
                        "count": p["count"],
                        "isLastOne": p["isLastOne"],
                        "rawLine": f"{p['rank']} {p['name']} x{p['count']}",
                    }
                    for p in normalized["prizes"]
                ]
        except Exception:
            pass

    parser = TreeBuilder()
    parser.feed(text)
    parser.close()

    lines: list[str] = []
    for node in parser.root.iter_nodes():
        if node.tag in ("li", "tr", "div", "p", "section", "article", "dd"):
            txt = node.full_text()
            if txt and len(txt) <= 220 and (PRIZE_RANK_RE.search(txt) or _extract_count(txt, allow_zero=True) is not None):
                # Prefer leaf-ish nodes so we don't lump multiple ranks together
                if len(ANY_RANK_RE.findall(txt)) <= 1:
                    lines.append(txt)

    counts = parse_counts_from_lines(lines)
    if not counts:
        # Fallback to plain text lines
        counts = parse_counts_from_lines(parser.root.full_text().splitlines())
    return counts


def scrape_counts_from_url(url: str) -> dict[str, Any]:
    raw, content_type, final_url = fetch_url_bytes(url)
    text = _decode_bytes(raw, content_type)
    counts = parse_counts_from_html_or_text(text, url=final_url, content_type=content_type)
    if not counts:
        raise ValueError("未能從此網址辨識出各賞的總籤數，請確認網頁包含「A賞 2/2」「總數 2」等資訊，或改用截圖辨識。")
    return {"sourceUrl": final_url, "counts": counts}


def _rank_merge_key(rank: str, is_last_one: bool = False) -> str:
    if is_last_one:
        return "LAST_ONE"
    s = re.sub(r"\s+", "", rank or "").upper()
    if LAST_ONE_RE.search(s):
        return "LAST_ONE"
    if s.startswith("SP") or "特別" in s:
        return "SP"
    return re.sub(r"[賞獎]$", "", s)


def scrape_dual_pool(content_url: str, counts_url: str) -> dict[str, Any]:
    """Fetch prize details/images from content_url and total counts from counts_url."""
    pool = scrape_pool_from_url(content_url)
    counts_res = scrape_counts_from_url(counts_url)

    count_map: dict[str, dict[str, Any]] = {}
    for item in counts_res["counts"]:
        key = _rank_merge_key(item["rank"], bool(item.get("isLastOne")))
        count_map[key] = item

    matched_any = False
    for prize in pool["prizes"]:
        key = _rank_merge_key(prize["rank"], bool(prize.get("isLastOne")))
        hit = count_map.pop(key, None)
        if hit:
            matched_any = True
            prize["count"] = 1 if prize.get("isLastOne") else int(hit["count"])

    if matched_any:
        pool["countsEstimated"] = False
    pool["countsSourceUrl"] = counts_res["sourceUrl"]
    return pool


def ocr_counts_from_image_bytes(image_bytes: bytes, suffix: str = ".png") -> dict[str, Any]:
    """Run Windows native OCR (zh-Hant-TW + ja fallback) on an uploaded screenshot."""
    ps_path = Path(__file__).resolve().parent / "ocr_helper.ps1"
    if not ps_path.is_file():
        raise RuntimeError("找不到 ocr_helper.ps1")

    fd, tmp_name = tempfile.mkstemp(suffix=suffix)
    os.close(fd)
    try:
        with open(tmp_name, "wb") as f:
            f.write(image_bytes)

        all_lines: list[str] = []
        raw_texts: list[str] = []
        for lang in ("zh-Hant-TW", "ja"):
            try:
                proc = subprocess.run(
                    [
                        "powershell",
                        "-NoProfile",
                        "-ExecutionPolicy",
                        "Bypass",
                        "-File",
                        str(ps_path),
                        "-ImgPath",
                        tmp_name,
                        "-LangTag",
                        lang,
                    ],
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                    timeout=20,
                )
            except FileNotFoundError:
                raise RuntimeError("圖片 OCR 功能目前僅支援 Windows 本機環境；若架設於 Linux 雲端主機，請改用雙網址或文字匯入數量。")
            if proc.returncode == 0 and proc.stdout.strip():
                try:
                    data = json.loads(proc.stdout.strip())
                    lines = data.get("lines") or []
                    if isinstance(lines, str):
                        lines = [lines]
                    all_lines.extend(lines)
                    if data.get("text"):
                        raw_texts.append(data["text"])
                except json.JSONDecodeError:
                    pass
            # If zh-Hant-TW already produced strong matches, still check ja only if few matches
            if lang == "zh-Hant-TW" and len(parse_counts_from_lines(all_lines)) >= 3:
                break

        counts = parse_counts_from_lines(all_lines)
        deduped_raw = "\n".join(dict.fromkeys(ln.strip() for ln in all_lines if ln.strip()))
        return {
            "rawText": deduped_raw or "\n".join(raw_texts),
            "counts": counts,
        }
    finally:
        try:
            os.remove(tmp_name)
        except OSError:
            pass
