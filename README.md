# fo-web

Push의 개인·기업 웹 앱이에요. 공고 탐색부터 지원 관리, 기업 채용과 AI 에이전트까지 브라우저에서 써요.

Push는 채용 공고를 찾는 개인과 공고를 올리는 기업을 잇는 서비스예요. 이 저장소는 그중 웹 클라이언트로, 개인은 공고·허브·소셜·지원 관리를, 기업은 공고·지원자·담당자·요금제·AI 에이전트를 써요. 모바일 앱(fo-mobile)의 WebView도 이 앱의 공고 상세와 프로필 상세를 열어요. 화면 문구는 한국어이고 글꼴은 Noto Sans KR이에요. Vite 6, React 19, React Router 7, TanStack Query 5, TypeScript 5.8로 만들었어요.

## 화면

하단 탭은 계정 유형에 따라 달라져요. 개인은 5개, 기업은 6개이고, 비로그인은 홈과 채용공고만 열려요.

| 탭 | 라우트 | 구현된 화면 |
| --- | --- | --- |
| 홈 | `/` | 홈(새로 올라온·마감 임박·이번 주 많이 본 공고, 바로가기), 알림(모두 읽음) |
| 채용공고 | `/jobs` | 채용공고 목록(직무·기술·경력·지역·고용형태 필터, 정렬, 더 불러오기), 공고 상세(적합도, 북마크·공유·지원) |
| 허브 | `/hub` | 허브(추천 프로필, 필터, 사람 검색), 프로필 상세(소개·경력·기술, 팔로우) |
| 소셜 | `/social` | 소셜(카테고리별 글, 이번 주 인기글, 글쓰기), 게시글 상세(본문·이미지, 댓글·답글, 공유) |
| 마이 (개인) | `/me` | 마이(프로필, 서류, 내 활동: 지원활동·캘린더·북마크·팔로우·게시글), 프로필 편집, 내 링크, 설정, 차단 목록 |
| 에이전트 (기업) | `/employer/chat` | 대화 목록, 새 대화(참고 공고, 외부 PDF 첨부), 대화 상세(스트리밍 응답, 도구 실행 승인, A2UI 카드) |
| 공고 관리 (기업) | `/employer/postings` | 공고 목록(상태·지원자 수·마감), 공고 등록, 공고 수정, 지원자 목록(단계 탭), 지원자 상세(서류·AI 리뷰·면접 질문·단계 변경) |

## 기능

`src/features/`의 모듈이 화면에 쓰는 기능 단위예요.

| 모듈 | 하는 일 |
| --- | --- |
| `postings` | 공고 목록·필터·정렬, 공고 상세·적합도, 북마크·공유·지원, 기업 공고 에디터. |
| `search` | 공고·사람·게시글 통합 검색, 최근·인기 검색어, 결과 하이라이트. |
| `applications` | 지원 활동과 캘린더, 기업 지원자 목록·상세·단계 변경, 지원서 서류. |
| `profile` | 프로필·경력·기술 편집, 서류 업로드와 AI 생성 문서, 링크, 팔로우, 허브 필터. |
| `offers` | 받은·보낸·보관 제안함, 제안 대화 스레드와 답장. |
| `social` | 글 목록·카테고리·인기글, 글쓰기, 댓글·답글. |
| `notifications` | 알림 목록, 운영자 공지 배너, 읽음 처리와 알림별 이동 경로. |
| `company` | 사업자 인증, 회사 정보, 담당자 초대·권한·좌석 관리. |
| `chat` | 기업 AI 에이전트 대화, 스트리밍 응답, 공고 초안·서류 검토·면접 질문 도구, 승인 모드, PDF 첨부. |
| `billing` | Basic·Pro·Ultra 플랜, 월 크레딧과 사용량, 크레딧 팩 구매, 토스페이먼츠 결제·해지·결제 내역. |
| `auth` | 로그인·회원가입, Google·Apple·GitHub·휴대폰 인증, 비밀번호 재설정, 계정 유형·약관 게이트. |
| `settings` | 알림·언어·테마 설정, 프로필 공개 범위, 차단 목록, 회원 탈퇴. |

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
  features/     applications·auth·billing·chat·company·notifications·offers·postings·profile·search·settings·social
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
