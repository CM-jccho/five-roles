#!/usr/bin/env python3
"""Design pass: capture the welcome, feed, diagnosis result and profile at desktop and phone sizes."""
import os
import sys

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.local/chromelibs/usr/lib/x86_64-linux-gnu:"
    "/workspace/.local/chromelibs/lib/x86_64-linux-gnu:"
    "/workspace/.local/chromelibs:" + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:4188/")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "shots")
os.makedirs(OUT, exist_ok=True)


def shot(page, name):
    page.wait_for_timeout(450)
    path = os.path.join(OUT, name + ".png")
    page.screenshot(path=path, full_page=False)
    print("shot", path)


def answer_all(page):
    for _ in range(7):
        page.locator(".option").nth(1).click()
        page.wait_for_timeout(220)


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        page = ctx.new_page()
        page.goto(BASE, wait_until="networkidle")
        page.evaluate("localStorage.clear()")
        page.reload(wait_until="networkidle")
        shot(page, "01-welcome-desktop")

        page.get_by_role("button", name="피드 둘러보기").click()
        page.wait_for_timeout(300)
        shot(page, "02-role-picker")
        page.get_by_role("button", name="이 역할로 시작").click()
        page.wait_for_timeout(500)
        shot(page, "03-feed-desktop")

        # open a thread and a comment
        page.locator(".post-action").first.click()
        page.wait_for_timeout(300)
        shot(page, "04-feed-thread")

        # profile menu
        page.get_by_role("button", name="내 프로필 열기").first.click()
        page.wait_for_timeout(300)
        shot(page, "05-profile-dialog")
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)

        # my record
        page.goto(BASE + "#/me", wait_until="networkidle")
        shot(page, "06-me-desktop")

        # diagnosis
        page.goto(BASE + "#/diagnosis", wait_until="networkidle")
        page.get_by_role("button", name="진단 시작").click()
        page.wait_for_timeout(300)
        shot(page, "07-diagnosis-question")
        answer_all(page)
        page.wait_for_timeout(600)
        shot(page, "08-diagnosis-result")
        page.screenshot(path=os.path.join(OUT, "09-diagnosis-result-full.png"), full_page=True)

        # mobile welcome + feed + result
        ctx2 = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        m = ctx2.new_page()
        m.goto(BASE, wait_until="networkidle")
        m.evaluate("localStorage.clear()")
        m.reload(wait_until="networkidle")
        shot(m, "10-welcome-mobile")
        m.get_by_role("button", name="피드 둘러보기").click()
        m.wait_for_timeout(250)
        m.get_by_role("button", name="이 역할로 시작").click()
        m.wait_for_timeout(500)
        shot(m, "11-feed-mobile")
        m.goto(BASE + "#/diagnosis", wait_until="networkidle")
        m.get_by_role("button", name="진단 시작").click()
        answer_all(m)
        m.wait_for_timeout(500)
        shot(m, "12-result-mobile")

        browser.close()


if __name__ == "__main__":
    try:
        run()
    except Exception as exc:
        print("FAILED", exc)
        sys.exit(1)
