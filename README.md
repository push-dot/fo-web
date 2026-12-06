# fo-web

Push의 개인·기업 웹 앱이에요. 공고 탐색부터 지원 관리, 기업 채용과 AI 에이전트까지 브라우저에서 써요.

Push는 채용 공고를 찾는 개인과 공고를 올리는 기업을 잇는 서비스예요. 이 저장소는 그중 웹 클라이언트로, 개인은 공고·허브·소셜·지원 관리를, 기업은 공고·지원자·담당자·요금제·AI 에이전트를 써요. 모바일 앱(fo-mobile)의 WebView도 이 앱의 공고 상세와 프로필 상세를 열어요. 화면 문구는 한국어이고 글꼴은 Noto Sans KR이에요. Vite 6, React 19, React Router 7, TanStack Query 5, TypeScript 5.8로 만들었어요.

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

```text
src/app/               라우터, 하단 탭, 셸, 인증 가드
src/pages/
  employer/            기업 인증, 공고, 지원자, 에이전트 화면
  home/                홈의 공고 섹션과 바로가기
  hub/                 추천 프로필과 필터, 사람 검색
  jobs/                채용공고 목록과 필터, 정렬
  legal/               약관, 개인정보, 동의 화면
  login/               로그인, 회원가입, 인증, 재설정
  my/                  프로필, 서류, 내 활동
  not-found/           없는 주소를 안내하는 화면
  notifications/       알림 목록과 모두 읽음
  offers/              받은 제안, 보낸 제안, 제안 상세
  posting/             공고 상세와 지원, 북마크
  profile/             프로필 상세, 경력, 기술, 팔로우
  search/              공고, 사람, 글 통합 검색
  settings/            알림, 테마, 공개 범위, 차단 목록
  social/              글 목록, 인기글, 게시글 상세
  support/             고객 지원 안내와 FAQ
src/features/
  applications/        지원 활동, 캘린더, 지원자 관리
  auth/                로그인, 회원가입, 인증, 계정 게이트
  billing/             플랜, 크레딧, 토스 결제
  chat/                기업 AI 에이전트 대화와 도구
  company/             사업자 인증, 회사 정보, 담당자 관리
  notifications/       알림, 운영자 공지, 읽음 처리
  offers/              받은 제안, 보낸 제안, 스레드 답장
  postings/            공고 목록, 상세, 지원, 에디터
  profile/             프로필, 경력, 서류, 팔로우
  search/              공고, 사람, 글 통합 검색
  settings/            알림, 테마, 차단, 탈퇴 설정
  social/              글, 댓글, 인기글, 글쓰기
src/shared/            API 클라이언트, 인증, A2UI, UI, SEO
worker/                Cloudflare Worker: 메타, 공고 SEO, 오류 수집
e2e/                   Playwright 화면과 axe 접근성 테스트
public/                정적 자산, sitemap, 보안 헤더
package.json           워크스페이스 의존성과 실행 스크립트 정의
vite.config.ts         Vite 빌드와 개발 서버 설정
wrangler.jsonc         Cloudflare Worker 배포와 정적 자산 설정
playwright.config.ts   Playwright e2e 실행 환경 설정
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
