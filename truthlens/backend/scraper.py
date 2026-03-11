import re
from typing import List
import requests
from urllib.parse import urlparse, urlunparse

from bs4 import BeautifulSoup
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


def _session() -> requests.Session:
    s = requests.Session()
    retries = Retry(
        total=3,
        backoff_factor=0.6,
        status_forcelist=[403, 429, 500, 502, 503, 504],
        allowed_methods=["GET"],
    )
    s.mount("http://", HTTPAdapter(max_retries=retries))
    s.mount("https://", HTTPAdapter(max_retries=retries))
    s.headers.update(
        {
            "User-Agent": (
                "Mozilla/5.0 (X11; Linux x86_64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0.0.0 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
            "Referer": "https://www.google.com/",
            "Connection": "keep-alive",
        }
    )
    return s


def _url_variants(url: str) -> List[str]:
    variants = [url]

    # Try AMP versions (some publishers allow easier access)
    if "?" in url:
        variants.append(url + "&output=amp")
    else:
        variants.append(url + "?output=amp")

    if not url.rstrip("/").endswith("/amp"):
        variants.append(url.rstrip("/") + "/amp")

    # Try m. subdomain
    p = urlparse(url)
    if p.netloc.startswith("www."):
        m_netloc = "m." + p.netloc[4:]
        variants.append(urlunparse((p.scheme, m_netloc, p.path, p.params, p.query, p.fragment)))

    # de-duplicate while preserving order
    seen = set()
    out = []
    for v in variants:
        if v not in seen:
            seen.add(v)
            out.append(v)
    return out


def _extract_text(html: str) -> str:
    soup = BeautifulSoup(html, "lxml")

    for tag in soup(["script", "style", "noscript", "iframe", "header", "footer", "nav", "aside"]):
        tag.decompose()

    selectors = [
        "article",
        "main article",
        "div[itemprop='articleBody']",
        ".article-content",
        ".story__content",
        ".ins_storybody",
        ".content",
        "main",
    ]

    chunks = []
    for sel in selectors:
        node = soup.select_one(sel)
        if not node:
            continue
        paras = [p.get_text(" ", strip=True) for p in node.find_all("p")]
        if paras:
            chunks = paras
            break

    if not chunks:
        chunks = [p.get_text(" ", strip=True) for p in soup.find_all("p")]

    text = "\n".join([c for c in chunks if c and len(c.split()) > 4])
    text = re.sub(r"\s+\n", "\n", text)
    text = re.sub(r"\n{2,}", "\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text).strip()
    return text


def scrape_article_text(url: str, timeout: int = 15) -> str:
    sess = _session()
    errors = []

    for candidate in _url_variants(url):
        try:
            r = sess.get(candidate, timeout=timeout, allow_redirects=True)
            r.raise_for_status()
            text = _extract_text(r.text)

            # Common anti-bot pages often contain tiny/non-article text.
            if len(text.split()) < 80:
                errors.append(f"{candidate} -> too little readable text")
                continue

            return text

        except requests.HTTPError as e:
            errors.append(f"{candidate} -> HTTP {getattr(e.response, 'status_code', 'error')}")
        except Exception as e:
            errors.append(f"{candidate} -> {e}")

    raise RuntimeError(
        "Unable to scrape this URL (likely blocked by publisher anti-bot rules). "
        "Please paste the article text directly.\n"
        + " | ".join(errors[:4])
    )


def is_valid_url(url: str) -> bool:
    try:
        p = urlparse(url.strip())
        return p.scheme in ("http", "https") and bool(p.netloc)
    except Exception:
        return False


# Backward-compatible alias (optional)
def scrape_article(url: str, timeout: int = 15) -> str:
    return scrape_article_text(url, timeout=timeout)
