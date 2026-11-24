#!/usr/bin/env python3
"""Astryx-style (React 19 + accessibility) review for FIVE.

Measures what can be checked in the DOM and stylesheet: token-only colour and type,
AA contrast of the declared tokens, touch targets, labels, icon hiding, heading
order, dialog focus, reduced motion, language switching and the result card's
accessible name.
"""
import json
import os
import re
import sys

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.local/chromelibs/usr/lib/x86_64-linux-gnu:"
    "/workspace/.local/chromelibs/lib/x86_64-linux-gnu:"
    "/workspace/.local/chromelibs:" + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:4188/")
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CSS = os.path.join(ROOT, "src", "styles", "app.css")
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("PASS  " if ok else "FAIL  ") + name + (f" | {detail}" if detail else ""))


def hex_to_rgb(value):
    value = value.strip().lstrip("#")
    if len(value) == 3:
        value = "".join(c * 2 for c in value)
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def luminance(rgb):
    def channel(c):
        c = c / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (channel(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(fg, bg):
    l1, l2 = sorted((luminance(hex_to_rgb(fg)), luminance(hex_to_rgb(bg))), reverse=True)
    return round((l1 + 0.05) / (l2 + 0.05), 2)


def token_block(css, selector):
    start = css.find(selector)
    if start < 0:
        return {}
    body = css[start : css.find("}", start)]
    return {m.group(1): m.group(2).strip() for m in re.finditer(r"--([\w-]+):\s*([^;]+);", body)}


def fresh(page):
    page.goto(BASE, wait_until="networkidle")
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(300)


def audit_page(page, where):
    order = page.evaluate("[...document.querySelectorAll('h1,h2,h3,h4')].map(h => +h.tagName[1])")
    skips = [(order[i - 1], order[i]) for i in range(1, len(order)) if order[i] > order[i - 1] + 1]
    check(f"{where}: 제목 단계", not skips, str(order))
    check(f"{where}: h1 하나", order.count(1) == 1, str(order))
    unlabeled = page.evaluate(
        """() => [...document.querySelectorAll('input, textarea, select')].filter(el => {
            if (el.type === 'hidden') return false;
            const id = el.id; const lab = id && document.querySelector(`label[for="${id}"]`);
            return !lab && !el.getAttribute('aria-label') && !el.closest('label');
        }).length"""
    )
    check(f"{where}: 입력 이름표", unlabeled == 0, str(unlabeled))
    unnamed = page.evaluate(
        "[...document.querySelectorAll('button')].filter(b => !(b.innerText.trim() || b.getAttribute('aria-label'))).length"
    )
    check(f"{where}: 버튼 이름", unnamed == 0, str(unnamed))
    loose = page.evaluate(
        """() => [...document.querySelectorAll('svg')].filter(s => {
            if (s.getAttribute('aria-hidden') === 'true') return false;
            const labelled = s.getAttribute('aria-label') || s.querySelector('title');
            return !labelled;
        }).length"""
    )
    check(f"{where}: 아이콘 숨김", loose == 0, str(loose))
    small = page.evaluate(
        """() => [...document.querySelectorAll('button')].filter(b => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && (r.width < 40 || r.height < 40);
        }).map(b => (b.innerText.trim() || b.getAttribute('aria-label')) + ':' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height))"""
    )
    check(f"{where}: 터치 40px", not small, str(small[:4]))
    overflow = page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
    check(f"{where}: 가로 넘침 없음", overflow, str(page.evaluate("document.documentElement.scrollWidth")))


def run():
    css = open(CSS, encoding="utf-8").read()
    root = token_block(css, ":root {")

    outside = re.sub(r":root[^{]*\{[^}]*\}", "", css)
    outside = re.sub(r"@font-face\s*\{[^}]*\}", "", outside)
    literal = re.findall(r"(?<![\w-])(#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\))", outside)
    fonts = re.findall(r"font-family:\s*([^;]+);", outside)
    literal_font = [v for v in fonts if not v.strip().startswith("var(")]
    check("색은 토큰으로만", not literal, str(literal[:3]))
    check("글꼴은 토큰으로만", not literal_font, str(literal_font[:2]))
    check("루트 토큰 40개 이상", len(root) >= 40, str(len(root)))
    check("transition: all 없음", "transition: all" not in css)
    check("overflow-x: clip 둘 이상", css.count("overflow-x: clip") >= 2)
    check("100vw 없음", "100vw" not in css)
    check("한글 단어 줄바꿈", "word-break: keep-all" in css)
    check("동작 줄이기 대체", "prefers-reduced-motion: reduce" in css)
    check("Hallmark 스탬프 첫 줄", css.lstrip().startswith("/* Hallmark"))

    pairs = [
        ("본문", root.get("ink"), root.get("paper"), 4.5),
        ("보조", root.get("ink-soft"), root.get("paper"), 4.5),
        ("약한 글자", root.get("ink-muted"), root.get("paper"), 4.5),
        ("강조", root.get("accent"), root.get("paper"), 4.5),
        ("버튼 글자", root.get("accent-ink"), root.get("accent"), 4.5),
        ("프로토타이퍼", root.get("role-prototyper"), root.get("paper"), 4.5),
        ("빌더", root.get("role-builder"), root.get("paper"), 4.5),
        ("스위퍼", root.get("role-sweeper"), root.get("paper"), 4.5),
        ("그로어", root.get("role-grower"), root.get("paper"), 4.5),
        ("메인테이너", root.get("role-maintainer"), root.get("paper"), 4.5),
    ]
    bad = []
    for name, fg, bg, need in pairs:
        if not fg or not bg or not fg.startswith("#") or not bg.startswith("#"):
            bad.append((name, "not hex"))
            continue
        value = ratio(fg, bg)
        if value < need:
            bad.append((name, value))
    check("AA 대비 (10쌍)", not bad, str(bad))

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR")
        page = ctx.new_page()
        fresh(page)

        check("html lang ko", page.evaluate("document.documentElement.lang") == "ko")
        check("title", bool(page.title()))
        check("meta description", page.evaluate("document.querySelector('meta[name=description]')?.content.length > 20"))
        check("React 19", json.load(open(os.path.join(ROOT, "package.json")))["dependencies"]["react"].startswith("^19"))
        check("view 이름표", page.locator('meta[name="viewport"]').count() == 1)
        audit_page(page, "웰컴")

        page.keyboard.press("Tab")
        outline = page.evaluate("getComputedStyle(document.activeElement).outlineStyle")
        check("포커스 링", outline not in ("none", ""), outline)
        page.emulate_media(reduced_motion="reduce")
        duration = page.evaluate("getComputedStyle(document.querySelector('.button')).transitionDuration")
        check("동작 줄이기 존중", duration in ("0.01ms", "0.00001s", "1e-05s", "0s"), duration)
        page.emulate_media(reduced_motion="no-preference")

        page.get_by_role("button", name=re.compile("피드 둘러보기")).click()
        page.wait_for_timeout(200)
        page.get_by_role("button", name=re.compile("이 역할로 시작")).click()
        page.wait_for_timeout(400)
        audit_page(page, "피드")
        check("탭 aria-selected", page.locator('.tab[aria-selected="true"]').count() == 1)
        check("추천 aria-pressed", page.locator(".vote-button").first.get_attribute("aria-pressed") == "false")
        check("슬롯 도트 이름표", "슬롯" in (page.locator(".slot-meter").get_attribute("aria-label") or ""))

        page.locator(".role-badge").click()
        page.wait_for_timeout(250)
        inside = True
        for _ in range(8):
            page.keyboard.press("Tab")
            inside = inside and page.evaluate("!!document.activeElement.closest('dialog')")
        check("대화상자 포커스 가둠", inside)
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)

        page.get_by_role("button", name="EN", exact=True).click()
        page.wait_for_timeout(250)
        check("영어 전환 lang", page.evaluate("document.documentElement.lang") == "en")
        check("영어 제목", page.locator(".feed-head h1").inner_text().strip() == "Know-how")
        page.get_by_role("button", name="KO", exact=True).click()
        page.wait_for_timeout(200)

        page.goto(BASE + "#/diagnosis", wait_until="networkidle")
        page.wait_for_timeout(250)
        page.get_by_role("button", name="진단 시작").click()
        page.wait_for_timeout(250)
        audit_page(page, "진단 문항")
        check("진행 표시 aria", page.locator('[role="progressbar"]').get_attribute("aria-valuenow") == "1")
        for pick in [0, 1, 2, 3, 4, 0, 1]:
            page.locator(".option").nth(pick).click()
            page.wait_for_timeout(150)
        page.wait_for_timeout(400)
        audit_page(page, "진단 결과")
        check("결과 카드 이름표", bool(page.locator(".result-card").get_attribute("aria-label")))
        check("적합도 다섯", page.locator(".fit-row").count() == 5)

        page.get_by_role("button", name="설정").click()
        page.wait_for_timeout(250)
        check("설정 입력 이름표", page.evaluate(
            """() => ['sb-url','sb-key'].every(id => !!document.querySelector(`label[for="${id}"]`))"""
        ))
        inside = True
        for _ in range(10):
            page.keyboard.press("Tab")
            inside = inside and page.evaluate("!!document.activeElement.closest('dialog')")
        check("설정 대화상자 포커스", inside)
        page.keyboard.press("Escape")

        ctx2 = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR")
        wide = ctx2.new_page()
        fresh(wide)
        check("데스크톱 가로 넘침 없음", wide.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        check("히어로 한 화면", wide.evaluate(
            "document.querySelector('.welcome h1').getBoundingClientRect().bottom < window.innerHeight"
        ))
        browser.close()

    passed = sum(1 for _, ok in results if ok)
    print(f"\n{passed}/{len(results)} Astryx checks passed")
    return passed, len(results)


if __name__ == "__main__":
    ok, total = run()
    sys.exit(0 if ok == total else 1)
