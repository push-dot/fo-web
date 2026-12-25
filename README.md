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

개발 서버는 `http://localhost:5174`에서 열려요. 구직자 앱만 띄울 때는 `pnpm --filter @push/fo-web dev:personal`(5176), 회사 앱만 띄울 때는 `pnpm --filter @push/fo-web dev:company`(5175)를 써요. 스테이징 API를 보려면 `dev:test`를 써요. e2e를 처음 돌릴 때는 `pnpm --filter @push/fo-web exec playwright install chromium`으로 브라우저를 먼저 받아요.

## 구조

```text
apps/company/          회사만 쓰는 화면
packages/pages/        두 쪽이 함께 쓰는 화면
packages/shell/        셸, 하단 탭, 인증 가드
packages/features/
  applications/        지원 활동, 캘린더, 지원자 관리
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
packages/auth/         로그인, 회원가입, 인증, 계정 게이트
packages/core/         API 클라이언트, 세션, SEO, 설정, 오류 수집
packages/ui/           디자인 컴포넌트, 스타일, A2UI
packages/worker/       Cloudflare Worker: 메타, 공고 SEO, 오류 수집
packages/testing/      가짜 서버, 목 데이터, e2e 도우미
src/                   지금 배포하는 합친 앱의 입구와 첫 화면, 법률·지원 페이지
e2e/                   Playwright 화면과 axe 접근성 테스트
public/                정적 자산, sitemap, 보안 헤더
```

`apps/*`는 서로 가져오지 않고, `packages/*`는 `apps/*`를 가져오지 않아요. 아래 방향(`pages·shell → features → auth → ui → core`)으로만 가져오고, `pnpm lint`가 확인해요. 기능은 도메인마다 `api`, `components`, `utils`를 둬요. 검색 엔진과 링크 미리보기 봇에는 Worker가 공고 메타·JSON-LD·`sitemap.xml`을 내려줘요.

## 테스트와 CI

`python3 scripts/health.py`를 실행하면 긴 파일, 꺼 둔 검사, 조용히 넘어가는 오류 수가 `health.json`보다 늘었는지 확인할 수 있어요.

| 명령 | 확인하는 것 |
| --- | --- |
| `pnpm --filter @push/fo-web test` | Vitest 단위·컴포넌트 테스트 |
| `pnpm --filter @push/fo-web typecheck` | TypeScript 검사 |
| `pnpm --filter @push/fo-web lint` | ESLint |
| `pnpm --filter @push/fo-web test:e2e` | Playwright 화면·axe 접근성 |

CI는 PR과 `develop`·`main` push에서 typecheck, lint, test, build, e2e를 돌려요. `main`에 머지하면 Cloudflare Workers 정적 자산으로 배포해요.

### 가짜 서버와 staging 비교하기

`packages/testing/mock`의 가짜 서버가 staging 서버와 똑같이 답하는지 명령 하나로 확인해요. 읽기는 응답의 모양을, 거절해야 하는 쓰기는 상태 코드와 에러 코드를 비교해요. 30초쯤 걸려요.

```sh
PUSH_STAGING_ACCOUNTS=<계정 파일 경로> node scripts/compare-fake.mjs
```

계정 파일에는 staging 테스트 계정(`person`, `members[]`의 `email`·`password`·`role`)을 적어요. 저장소에는 넣지 마세요. 실제 계정으로는 실행하지 마세요. 거절 확인용 쓰기를 staging에 보내고, 일정 하나를 만들었다가 지워요.

## 관련 링크

- [배포](https://push.devcyjoon.tech) — 프로덕션 웹
- [push-fe](https://github.com/push-dot/push-fe) — 웹·모바일 워크스페이스
- [push-be](https://github.com/push-dot/push-be) — API 서버
- [fo-mobile](https://github.com/push-dot/fo-mobile) — 모바일 앱
- [push-bot](https://github.com/push-dot/push-bot) — iOS Bot 앱
- [기능 명세](https://github.com/push-dot/push-workspace/blob/main/docs/feature-spec.md) — 화면과 규칙 기준
