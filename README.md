# fo-web

Push의 개인·기업 웹 앱이에요. 공고 탐색부터 지원 관리, 기업 채용과 AI 에이전트까지 브라우저에서 써요.

Push는 채용 공고를 찾는 개인과 공고를 올리는 기업을 잇는 서비스예요. 이 저장소는 그중 웹 클라이언트로, 개인은 공고·허브·소셜·지원 관리를, 기업은 공고·지원자·담당자·요금제·AI 에이전트를 써요. 모바일 앱(fo-mobile)의 WebView도 이 앱의 공고 상세와 프로필 상세를 열어요. 화면 문구는 한국어이고 글꼴은 Noto Sans KR이에요. Vite 6, React 19, React Router 7, TanStack Query 5, TypeScript 5.8로 만들었어요.

## 주요 기능과 화면

- **공고 탐색** — 홈의 신규·마감 임박·인기 공고, 직무·기술·경력·지역·고용형태 필터와 정렬, 공고·사람·글 통합 검색.
- **공고 상세와 지원** — 공고별 적합도, 북마크, 공유, 지원서 제출. 지원 전에 연락처를 확인해요.
- **커리어 관리** — 프로필·경력·기술·링크·서류 관리, 지원 단계 추적, 면접·마감 일정을 모은 캘린더와 Google 캘린더 연결 상태.
- **허브와 소셜** — 프로필 카드와 필터, 팔로우, 게시글·댓글·인기글, 받은·보낸 제안함과 1:1 대화.
- **기업 채용** — 사업자 확인, 공고 작성·수정·마감, 지원자 목록·상세·단계 변경, 담당자 초대와 권한 관리.
- **기업 에이전트** — 스트리밍 AI 대화로 공고 초안을 만들고, 서류를 검토하고, 면접 질문을 뽑아요. 외부 PDF 첨부(Ultra)와 실행 전 승인 모드를 지원하고, 결과는 A2UI 카드로 보여 줘요.
- **요금제와 크레딧** — Basic·Pro·Ultra 플랜, 월 크레딧과 사용량, 크레딧 팩 구매, 토스페이먼츠 결제·해지·영수증.
- **알림·설정·고객 지원** — 알림과 운영자 공지, 차단 목록, 계정 설정·탈퇴, FAQ가 있는 고객 지원 페이지.

## 요구 사항

- Node.js 22
- pnpm 11.0.4
- [push-fe](https://github.com/push-dot/push-fe) 워크스페이스 체크아웃. 이 저장소는 그 안의 `apps/fo-web` 서브모듈이에요.
- e2e를 돌릴 때는 Playwright Chromium

이 저장소만으로는 설치되지 않아요. 의존성이 `workspace:*`라 push-fe 루트에서 설치해야 해요.

## 시작하기

```sh
git clone --recurse-submodules https://github.com/push-dot/push-fe.git
cd push-fe
pnpm install
pnpm --filter @push/fo-web dev        # http://localhost:5174
pnpm --filter @push/fo-web test       # Vitest
pnpm --filter @push/fo-web build      # e2e 전에 빌드
pnpm --filter @push/fo-web test:e2e   # Playwright
```

개발 서버는 `http://localhost:5174`에서 열려요. 스테이징 API를 보려면 `dev:test`를 써요. e2e를 처음 돌릴 때는 `pnpm --filter @push/fo-web exec playwright install chromium`으로 브라우저를 먼저 받아요.

## 구조

```
src/
  app/          라우터, 셸, 인증 가드, 테마
  pages/        라우트별 화면 (개인·기업)
  features/     기능 단위 API·컴포넌트·순수 로직
  shared/       API 클라이언트, 인증, A2UI, UI, SEO
  main.tsx      앱 진입점
worker/         Cloudflare Worker: 라우트 메타, 공고 SEO, 오류 수집
e2e/            Playwright 공개 화면·axe 접근성 테스트
public/         정적 자산, sitemap, 보안 헤더
```

화면과 기능을 `app → pages → features → shared`로 나눠요. `features/`는 도메인마다 `api`, `components`, `utils`를 두고, 화면은 `pages/`에서 조립해요. 검색 엔진과 링크 미리보기 봇에는 Worker가 공고 메타·JSON-LD·`sitemap.xml`을 내려줘요.

## 테스트와 CI

| 명령 | 확인하는 것 |
| --- | --- |
| `pnpm --filter @push/fo-web test` | Vitest 단위·컴포넌트 테스트 |
| `pnpm --filter @push/fo-web typecheck` | TypeScript 검사 |
| `pnpm --filter @push/fo-web lint` | ESLint |
| `pnpm --filter @push/fo-web test:e2e` | Playwright 화면·axe 접근성 |

CI는 PR과 `develop`·`main` push에서 typecheck, lint, test, build, e2e를 돌려요. `main`에 머지하면 Cloudflare Workers 정적 자산으로 배포해요.

## 관련 링크

- [배포](https://push.devcyjoon.tech) — 프로덕션 웹
- [push-fe](https://github.com/push-dot/push-fe) — 웹·모바일 워크스페이스
- [push-be](https://github.com/push-dot/push-be) — API 서버
- [fo-mobile](https://github.com/push-dot/fo-mobile) — 모바일 앱
- [push-bot](https://github.com/push-dot/push-bot) — iOS Bot 앱
- [기능 명세](https://github.com/push-dot/push-workspace/blob/main/docs/feature-spec.md) — 화면과 규칙 기준
