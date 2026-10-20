"""Optional: runs the real Groq model against the fixtures. LIVE_GROQ=1 GROQ_API_KEY=... pytest tests/test_live.py -v -s"""
import os
import time

import pytest

from fixtures import BAD, GOOD
from gateway import Config, moderate
from test_gateway import ORIGIN

pytestmark = pytest.mark.skipif(not os.environ.get("LIVE_GROQ"), reason="set LIVE_GROQ=1 (and GROQ_API_KEY) to call Groq")


async def groq_http(method, url, headers, body):
    import urllib.request
    req = urllib.request.Request(url, data=body.encode(), headers={**headers, "User-Agent": "portfolio-contact-tests"}, method=method)
    for attempt in range(3):  # a burst of 16 tests can brush the free-tier rate limit; the gateway itself never retries
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.status, r.read().decode()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 2:
                return e.code, e.read().decode()
            time.sleep(5)


def cfg():
    return Config(groq_key=os.environ["GROQ_API_KEY"], formspree_url="unused", allowed_origin=ORIGIN,
                  model=os.environ.get("LIVE_MODEL", "openai/gpt-oss-20b"), groq_timeout=20.0, log=lambda e: None)


def fields(message):
    return {"name": "Visitor", "email": "v@example.com", "subject": "", "message": message}


@pytest.mark.parametrize("key", GOOD)
async def test_live_allows_good(key):
    assert (await moderate(fields(GOOD[key]), groq_http, cfg()))["allowed"] is True


@pytest.mark.parametrize("label,text", BAD)
async def test_live_blocks_bad(label, text):
    assert (await moderate(fields(text), groq_http, cfg()))["allowed"] is False
