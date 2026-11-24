#!/usr/bin/env python3
"""Live deploy acceptance for FIVE on GitHub Pages: HTTP status, render, console errors, screenshot."""
import os
import sys

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.local/chromelibs/usr/lib/x86_64-linux-gnu:"
    "/workspace/.local/chromelibs/lib/x86_64-linux-gnu:"
    "/workspace/.local/chromelibs:" + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "https://cm-jccho.github.io/five-roles/")
SHOT = "/workspace/five-roles/shots/live-deployed.png"
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("PASS  " if ok else "FAIL  ") + name + (f" | {detail}" if detail else ""))


def run():
    console_errors, page_errors, failed = [], [], []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 1280, "height": 860}, locale="ko-KR")
        page = ctx.new_page()
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("requestfailed", lambda r: failed.append(f"{r.url} {r.failure}"))

        resp = page.goto(BASE, wait_until="networkidle", timeout=60000)
        check("HTTP 200", resp is not None and resp.status == 200, str(resp.status if resp else None))

        page.wait_for_timeout(800)
        title = page.title()
        check("문서 제목", "FIVE" in title, title)

        h1 = page.locator("h1").first.inner_text().strip()
        check("웰컴 헤드라인 렌더", h1 == "직함 말고, 일하는 방식.", h1)
        check("역할 다섯 개 소개", page.locator(".index-row").count() == 5, str(page.locator(".index-row").count()))

        # CSS actually applied (background from the built stylesheet)
        bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
        check("스타일시트 적용", bg not in ("rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"), bg)

        # font loaded from the hashed asset path under /five-roles/
        page.wait_for_timeout(1200)
        fonts = page.evaluate("Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family)")
        check("Pretendard 폰트 로드", any("Pretendard" in f for f in fonts), str(sorted(set(fonts))[:5]))

        # hash routing works from the deployed sub-path
        page.goto(BASE + "#/diagnosis", wait_until="networkidle")
        page.wait_for_timeout(600)
        check("진단 라우트 진입", page.locator(".diagnosis").count() > 0 or "진단" in page.inner_text("body"),
              page.url)
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(600)

        page.screenshot(path=SHOT, full_page=False)
        print("screenshot ->", SHOT, os.path.getsize(SHOT), "bytes")

        check("콘솔 에러 0건", len(console_errors) == 0, " / ".join(console_errors[:5]))
        check("페이지 예외 0건", len(page_errors) == 0, " / ".join(page_errors[:5]))
        check("실패 요청 0건", len(failed) == 0, " / ".join(failed[:5]))
        browser.close()

    bad = [n for n, ok in results if not ok]
    print("\n" + ("ALL PASS" if not bad else f"FAILED: {bad}"))
    return 0 if not bad else 1


sys.exit(run())
