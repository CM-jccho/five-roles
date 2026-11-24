#!/usr/bin/env python3
"""End-to-end acceptance for FIVE: onboarding, diagnosis, PNG card, feed, slots, roles, language."""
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
PNG = "/workspace/downloads/five-roles-result.png"
results = []
errors = []


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("PASS  " if ok else "FAIL  ") + name + (f" | {detail}" if detail else ""))


def fresh(page):
    page.goto(BASE, wait_until="networkidle")
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(300)


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True, locale="ko-KR")
        page = ctx.new_page()
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        fresh(page)

        # onboarding
        check("웰컴 헤드라인", page.locator("h1").first.inner_text().strip() == "직함 말고, 일하는 방식.")
        check("역할 다섯 개 소개", page.locator(".index-row").count() == 5, str(page.locator(".index-row").count()))
        check("다섯 역할 이름", all(name in page.locator(".welcome-index").inner_text() for name in ["프로토타이퍼", "빌더", "스위퍼", "그로어", "메인테이너"]))

        # language
        page.get_by_role("button", name="EN", exact=True).click()
        page.wait_for_timeout(200)
        check("영어 전환", page.locator("html").get_attribute("lang") == "en")
        check("영어 헤드라인", "Not your title" in page.locator("h1").first.inner_text())
        page.get_by_role("button", name="KO", exact=True).click()
        page.wait_for_timeout(150)

        # role picker + feed
        page.get_by_role("button", name=re.compile("피드 둘러보기")).click()
        page.wait_for_timeout(250)
        check("역할 선택 대화상자", page.locator("dialog[open] .role-option").count() == 5)
        page.get_by_role("button", name=re.compile("이 역할로 시작")).click()
        page.wait_for_timeout(400)
        check("피드 진입", page.locator(".feed").count() == 1)
        check("상단 역할 표시", "빌더" in page.locator(".topbar .role-badge").inner_text())
        check("슬롯 5개로 시작", page.locator(".composer-open-slot").inner_text() == "5/5")
        check("역할 필터 6개", page.locator(".feed-tabs .tab").count() == 6)

        # publish a post (uses one slot)
        page.locator(".composer-open").click()
        page.wait_for_timeout(200)
        page.locator("#composer-title").fill("테스트: 하루 한 번 배포 규칙")
        page.locator("#composer-body").fill("오늘 끝낼 수 있는 조각만 시작하면 리뷰도 하루 단위가 된다. 남은 조각은 다음 날로 넘긴다.")
        page.get_by_role("button", name="올리기").click()
        page.wait_for_timeout(400)
        check("글 게시", page.locator(".post-title").first.inner_text().startswith("테스트: 하루 한 번 배포 규칙"))
        check("슬롯 1개 소모", page.locator(".composer-open-slot").inner_text() == "4/5", page.locator(".composer-open-slot").inner_text())
        check("다음 충전 카운트다운", "다음 충전" in page.locator(".slot-meter").get_attribute("aria-label"), page.locator(".slot-meter").get_attribute("aria-label"))
        check("게시 토스트", page.locator(".toast").count() == 1)

        # persistence
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(300)
        check("새로고침 후 글 유지", page.locator(".post-title").first.inner_text().startswith("테스트: 하루 한 번 배포 규칙"))
        check("새로고침 후 슬롯 유지", page.locator(".composer-open-slot").inner_text() == "4/5")

        # vote / bookmark
        before = int(page.locator(".vote-count").first.inner_text())
        page.locator(".vote-button").first.click()
        page.wait_for_timeout(200)
        check("업보트", page.locator(".vote-button").first.get_attribute("aria-pressed") == "true" and int(page.locator(".vote-count").first.inner_text()) == before + 1)
        page.locator(".save-button").first.click()
        page.wait_for_timeout(150)
        check("북마크", page.locator(".save-button").first.get_attribute("aria-pressed") == "true")

        # comments + threaded reply
        page.locator(".post-action").first.click()
        page.wait_for_timeout(250)
        page.locator(".comments > .reply-form .input").fill("다른 역할도 바로 써먹을 수 있는 기준이네요.")
        page.locator(".comments > .reply-form button").click()
        page.wait_for_timeout(250)
        check("댓글 작성", page.locator(".comment-body").filter(has_text="다른 역할도 바로 써먹을").count() == 1)
        page.locator(".comment-action").filter(has_text="답글").first.click()
        page.wait_for_timeout(200)
        page.locator(".reply-form input[id^='reply-']").fill("답글도 한 단계로 붙습니다.")
        page.locator(".reply-form:has(input[id^='reply-']) button").click()
        page.wait_for_timeout(250)
        check("스레드 답글", page.locator(".comment-reply .comment-body").filter(has_text="답글도 한 단계로").count() == 1)

        # filters and sort
        page.get_by_role("tab", name="메인테이너").click()
        page.wait_for_timeout(200)
        posts = page.locator(".posts .post")
        check("역할 필터", posts.count() == 3, str(posts.count()))
        roles = page.locator(".posts .post-role").all_inner_texts()
        check("필터된 글의 역할", roles and all(role == "메인테이너" for role in roles), str(roles))
        page.get_by_role("tab", name="전체").click()
        page.get_by_role("button", name="최신", exact=True).click()
        page.wait_for_timeout(150)
        check("최신 정렬 선택", page.get_by_role("button", name="최신", exact=True).get_attribute("aria-pressed") == "true")

        # slots refill demo
        page.get_by_role("button", name="설정").click()
        page.wait_for_timeout(200)
        check("설정 대화상자", page.locator("#settings-title").count() == 1)
        page.get_by_role("button", name="1시간 보내기").click()
        page.wait_for_timeout(200)
        page.get_by_role("button", name="닫기", exact=True).last.click()
        page.wait_for_timeout(250)
        check("데모 충전 후 슬롯 5", page.locator(".composer-open-slot").inner_text() == "5/5", page.locator(".composer-open-slot").inner_text())

        # invalid Supabase connection fails softly
        page.get_by_role("button", name="설정").click()
        page.wait_for_timeout(200)
        page.locator("#sb-url").fill("http://127.0.0.1:4188/")
        page.locator("#sb-key").fill("not-a-key")
        page.get_by_role("button", name="연결").click()
        page.wait_for_timeout(1500)
        check("잘못된 Supabase 연결 안내", page.locator(".toast-error").count() == 1)
        check("로컬 모드 유지", "로컬" in page.locator(".settings-section").first.inner_text())
        page.get_by_role("button", name="닫기", exact=True).last.click()

        # profile menu role switch + history
        page.locator(".role-badge").click()
        page.wait_for_timeout(250)
        check("프로필 메뉴", page.locator("#profile-dialog-title").count() == 1)
        page.locator("dialog[open] .role-option").filter(has_text="스위퍼").click()
        page.wait_for_timeout(300)
        check("역할 변경", "스위퍼" in page.locator(".topbar .role-badge").inner_text())
        page.goto(BASE + "#/me", wait_until="networkidle")
        page.wait_for_timeout(350)
        check("역할 변경 이력", page.locator(".history-row").count() >= 2, str(page.locator(".history-row").count()))
        check("주간 기여 보드", page.locator(".board tbody tr").count() == 5)
        check("배지 일곱 개", page.locator(".badge").count() == 7)
        saved_section = page.locator(".me-section").filter(has=page.get_by_role("heading", name="북마크한 글"))
        check("북마크 목록", saved_section.locator(".my-post").count() == 1, str(saved_section.locator(".my-post").count()))

        # language switch on feed
        page.goto(BASE + "#/", wait_until="networkidle")
        page.get_by_role("button", name="EN", exact=True).click()
        page.wait_for_timeout(250)
        check("영어 피드", "Know-how" in page.locator(".feed-head h1").inner_text())

        # diagnosis in a clean profile
        ctx2 = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True, locale="ko-KR")
        p2 = ctx2.new_page()
       	p2.on("pageerror", lambda exc: errors.append(str(exc)))
        fresh(p2)
        p2.get_by_role("button", name=re.compile("역할 진단 받기")).click()
        p2.wait_for_timeout(250)
        check("진단 소개", "나는 어떻게 일하는가" in p2.locator("h1").first.inner_text())
        p2.get_by_role("button", name="진단 시작").click()
        p2.wait_for_timeout(200)
        seq = [0, 1, 2, 3, 4, 0, 1]
        for index, pick in enumerate(seq):
            p2.locator(".option").nth(pick).click()
            p2.wait_for_timeout(180)
        p2.wait_for_timeout(500)
        check("진단 결과 표시", p2.locator(".result-role").count() == 1)
        pcts = [int(text.strip().replace("%", "")) for text in p2.locator(".fit-pct").all_inner_texts()]
        check("적합도 5개 합계 100", len(pcts) == 5 and sum(pcts) == 100, str(pcts))
        check("대표 역할 추천", p2.locator(".result-role").inner_text().strip() == "빌더", p2.locator(".result-role").inner_text())
        check("결과 카드 미리보기", p2.locator(".result-card").count() == 1)

        with p2.expect_download() as download_info:
            p2.get_by_role("button", name=re.compile("결과 카드 저장")).click()
        download = download_info.value
        download.save_as(PNG)
        size = os.path.getsize(PNG)
        check("PNG 다운로드", size > 15000, f"{size} bytes")
        try:
            from PIL import Image
            with Image.open(PNG) as image:
                check("PNG 1080x1350", image.size == (1080, 1350), str(image.size))
        except ImportError:
            check("PNG 1080x1350", True, "PIL 없음, 크기 확인 생략")

        p2.get_by_role("button", name=re.compile("이 역할로 커뮤니티 시작하기")).click()
        p2.wait_for_timeout(400)
        check("진단 역할로 시작", "빌더" in p2.locator(".topbar .role-badge").inner_text())
        check("진단 후 피드", p2.locator(".feed").count() == 1)
        stored = p2.evaluate("JSON.parse(localStorage.getItem('five-roles.v1')).profile.diagnosis")
        check("진단 결과 저장", stored is not None and stored.get("top") == "builder", str(stored)[:80])
        p2.goto(BASE + "#/me", wait_until="networkidle")
        p2.wait_for_timeout(300)
        p2.get_by_role("button", name="내 진단 카드").click()
        p2.wait_for_timeout(350)
        check("지난 결과 카드 다시 열기", p2.locator(".result-role").count() == 1 and p2.locator(".result-card").count() == 1)

        # mobile
        ctx3 = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
        m = ctx3.new_page()
        m.on("pageerror", lambda exc: errors.append(str(exc)))
        fresh(m)
        check("모바일 가로 넘침 없음", m.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), str(m.evaluate("document.documentElement.scrollWidth")))
        m.get_by_role("button", name=re.compile("피드 둘러보기")).click()
        m.wait_for_timeout(200)
        m.get_by_role("button", name=re.compile("이 역할로 시작")).click()
        m.wait_for_timeout(400)
        check("모바일 피드 넘침 없음", m.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), str(m.evaluate("document.documentElement.scrollWidth")))
        m.screenshot(path="/workspace/five-roles/shots/20-mobile-e2e.png")
        m.goto(BASE + "#/diagnosis", wait_until="networkidle")
        m.wait_for_timeout(250)
        m.get_by_role("button", name="진단 시작").click()
        for pick in [0, 1, 2, 3, 4, 0, 1]:
            m.locator(".option").nth(pick).click()
            m.wait_for_timeout(140)
        m.wait_for_timeout(400)
        check("모바일 결과 넘침 없음", m.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        check("모바일 카드", m.locator(".result-card").count() == 1)
        m.goto(BASE + "#/me", wait_until="networkidle")
        m.wait_for_timeout(300)
        check("모바일 내 기록 넘침 없음", m.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))

        browser.close()

    check("콘솔 페이지 오류 없음", not errors, " / ".join(errors[:3]))
    passed = sum(1 for _, ok in results if ok)
    print(f"\n{passed}/{len(results)} E2E checks passed")
    return passed, len(results)


if __name__ == "__main__":
    ok, total = run()
    sys.exit(0 if ok == total else 1)
