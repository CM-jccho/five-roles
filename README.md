# FIVE

**라이브: https://cm-jccho.github.io/five-roles/ **일하는 방식**으로 모이는 익명 노하우 커뮤니티. 다섯 역할(프로토타이퍼, 빌더, 스위퍼, 그로어, 메인테이너) 중 지금의 나를 고르고, 익명으로 실전 노하우를 올리고, 다른 역할의 글에 추천·북마크·스레드 댓글로 답한다.

- 역할 진단: 7문항, 역할별 적합도 %, 대표 역할, 강점·주의점·파트너·첫 미션, **1080×1350(4:5) PNG 결과 카드**. 지난 결과 카드는 다시 풀지 않고 바로 열 수 있다.
- 피드: 단일 컬럼 타임라인, 역할 필터, 인기/최신 정렬, 추천·북마크·스레드 댓글. 북마크한 글은 내 기록에서 모아 본다.
- 슬롯: 1시간마다 1개 자동 충전, 최대 5개. 글쓰기에 1개, 댓글은 무료
- 게이미피케이션: 전체 레벨과 역할별 XP·레벨, 연속 기록, 크로스 역할 배지(역할 쌍 5개, 다른 역할에 답하기, 다섯 역할 완주), 주간 역할 기여 보드
- 언어: 한국어 / English 실시간 전환
- 저장: 기본은 `localStorage` + 시드 15건. Supabase를 연결하면 피드·로그인·슬롯이 여러 사람 사이에서 동기화된다.

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc --noEmit && vite build
npm run preview    # dist 미리보기
```

Node 22, React 19, TypeScript, Vite. 런타임은 정적 파일만 있으면 된다(`dist/`).

## Supabase 연결

1. Supabase 프로젝트를 만든다.
2. SQL Editor에서 [`supabase/schema.sql`](supabase/schema.sql)을 실행한다. 테이블, RLS, 투표/슬롯 함수, Realtime 설정이 한 번에 들어간다.
3. Authentication → Providers에서 **Anonymous sign-ins**를 켠다. 구글 로그인을 쓰려면 Google provider도 켠다.
4. 연결 방법 두 가지:
   - 앱 오른쪽 위 톱니 → **설정과 데이터 → Supabase 연결**에 Project URL과 anon key를 넣는다. (브라우저에만 저장)
   - 또는 `.env`에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`를 넣고 빌드한다. [`.env.example`](.env.example) 참고.

연결되면 첫 진입 시 익명 세션(`signInAnonymously`)을 만들고 `profiles`에 프로필을 upsert한다. 피드는 Realtime 구독으로 새 글·댓글을 받아온다. 연결이 끊겨도 로컬 사본으로 계속 동작한다.

> anon key는 공개되어도 되는 키다. 비밀 키(service_role)는 절대 프론트에 넣지 않는다.

### 스키마 요약

| 테이블 | 역할 |
| --- | --- |
| `profiles` | 익명 핸들 시드, 현재 역할, XP, 활동일, 진단 결과, 역할 변경 이력 |
| `posts` | 역할 태그가 붙은 노하우. `upvotes`는 함수로만 갱신 |
| `comments` | `parent_id`로 한 단계 답글 |
| `post_votes` / `bookmarks` / `comment_likes` | 사용자별 반응 |
| `slot_states` | 사용자별 슬롯 수와 다음 충전 시각 |
| `toggle_post_vote`, `toggle_comment_like`, `consume_slot` | 원자적 카운트/슬롯 처리 (security definer) |

## 동작 규칙

### 슬롯
- `localStorage`의 타임스탬프를 기준으로 실제 시간이 지나면 1시간마다 1개가 찬다. 최대 5개.
- 가득 찬 상태에서 글을 쓰면 그 순간부터 다음 충전 시계가 돈다.
- 설정 → **데모: 시간 보내기**는 충전을 확인하려고 1시간을 앞으로 보낸다. 서비스 데이터는 바뀌지 않는다.
- 글쓰기에만 슬롯을 쓴다. 댓글·답글은 무료다(대화가 끊기지 않게).

### 역할 진단
- 7문항, 각 선택지는 여러 역할에 가중치를 준다. 점수를 합산해 총합 100%가 되도록 내림 후 나머지를 소수점이 큰 순서로 분배한다.
- 결과 카드는 화면의 DOM 카드와 같은 내용을 `<canvas>` 1080×1350으로 다시 그려 PNG로 내려받는다.
- 결과에서 **이 역할로 커뮤니티 시작하기**를 누르면 역할과 진단 결과가 프로필에 적용되고 피드로 이동한다. 이미 프로필이 있으면 역할 변경 이력이 남는다.

### 게이미피케이션
- XP: 글 +20, 댓글 +6, 진단 +10. 역할별 XP는 따로 쌓이며, 역할별 레벨은 내 기록에서 확인한다.
- 레벨: 0 / 50 / 140 / 280 / 480 / 750 / 1100 XP.
- 배지: 인접한 두 역할에 각각 기록을 남기면 열린다(프로토타이퍼+빌더, 빌더+스위퍼, 스위퍼+그로어, 그로어+메인테이너, 메인테이너+프로토타이퍼). 다른 역할의 글에 답하면 ‘건너온 조언’, 다섯 역할을 모두 채우면 완주 배지.
- 보드: 이번 주(월요일 시작) 역할별 글·댓글 수. 시드 커뮤니티 수치에 내 기여가 더해진다.

### 익명성
- 이름·이메일은 선택이다. 피드에는 역할과 `#100~#999` 익명 번호만 보인다.
- Supabase 모드에서도 프로필의 이메일은 본인만 읽는다(RLS).

## 배포

`main`은 소스, `gh-pages`는 빌드 결과물(`dist/`)이며 GitHub Pages가 `gh-pages` 루트를 서빙한다.
`vite.config.ts`의 `base`는 `/five-roles/`(프로젝트 페이지 하위 경로)로 고정되어 있다.

```bash
npm run build
# dist/ 내용을 gh-pages 브랜치로 올린다 (.nojekyll 포함)
```

## 시드 데이터
`src/data/seed.ts`에 역할별 3건씩 15건의 노하우와 22개 댓글이 한국어/영어로 들어 있다. Supabase를 연결하고 실제 글이 생기면 원격 피드가 우선 표시된다.

## 검수

```bash
# 정적 서버 (dist)
python3 -m http.server 4188 --directory dist

# E2E: 온보딩, 진단, 카드 PNG 다운로드, 글쓰기/슬롯, 투표/북마크, 댓글, 역할 전환, 언어 전환
BASE_URL=http://127.0.0.1:4188/ python3 tests/e2e.py

# 라이브 배포 검수: HTTP 200, 렌더링, 폰트/스타일, 해시 라우트, 콘솔 에러 0건, 스크린샷
python3 tests/live_check.py

# Astryx-style React 19·접근성 검사
BASE_URL=http://127.0.0.1:4188/ python3 tests/astryx.py

# 스크린샷
BASE_URL=http://127.0.0.1:4188/ python3 tests/shots.py
```

Hallmark sloplint:

```bash
node <hallmark>/scripts/sloplint.mjs src --genre editorial --scope app --url http://127.0.0.1:4188/
```

## 폴더

```
src/
  App.tsx            해시 라우팅(#/, #/diagnosis, #/me)
  components/        TopBar, Welcome, Feed, PostItem, DiagnosisPage, MePage, dialogs
  data/              역할 메타, 시드 피드, 진단 문항/결과 카피, 타입
  i18n/strings.ts    KO/EN 문자열
  lib/               useApp(상태·액션), slots, progress, resultCard(canvas), supabase
  styles/app.css     토큰 + 전체 스타일 (Pretendard woff2 번들)
supabase/schema.sql
tests/               e2e.py, astryx.py, shots.py
```
