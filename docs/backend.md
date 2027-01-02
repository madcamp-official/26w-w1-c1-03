# Backend Architecture (`snowlog-api`)

Snowlog & Sandlog는 프론트엔드(Next.js, `:3000`)와 백엔드 API 서버(독립 Node.js HTTP 서버, `:4000`)가 **물리적으로 분리된 2-프로세스 아키텍처**로 동작합니다.

```mermaid
flowchart LR
    B["Browser / Mobile"] --> FE["Frontend Server (:3000)\nNext.js App Router\nsrc/ui · SSR · /api 프록시"]
    FE -->|"HTTP (BACKEND_URL)"| BE["Backend API Server (:4000)\nbackend/server.mjs\n/health · CORS · 도메인 라우터"]
    BE --> DB[("PostgreSQL / PGlite")]
    BE --> FS[(".uploads/ JPEG")]
```

## 디렉터리 구조

- `backend/server.mjs` — 독립 HTTP 서버 진입점(`API_HOST`, `API_PORT`), CORS 처리, 본문 크기 제한(10MB), 우아한 종료(`SIGINT`/`SIGTERM`)
- `backend/router.mjs` — `GET /health` 헬스체크, CSRF `Origin` 검증, 도메인 라우터 분기(Next.js 의존성 없음)
- `backend/core.mjs` — 표준 Web `Response`/쿠키 직렬화, 세션 조회, 사진 변환·AI 검증, 공통 에러 처리
- `backend/db.mjs` — PostgreSQL `pg` 커넥션 풀
- `backend/routes/`
  - `auth.mjs` — `/api/me`, `/api/auth/kakao*`, `/api/guest`, `/api/demo`, `/api/logout`, `/api/area`
  - `posts.mjs` — `/api/posts*`, `/api/preview`, `/api/countdown`, `/api/forecast/:id`, `/api/sky`, `/api/analyze`
  - `shares.mjs` — `/api/shares`, `/api/shares/:code`
  - `photos.mjs` — `/api/photo/{posts,history,art,pin,share}/:id`
  - `board.mjs` — `/api/board`, `/api/board/:id`, `/api/board/:id/reply*`

## 실행 방법

### 1. 통합 실행 (단일 VM · 로컬 기본)
```powershell
npm.cmd run dev     # 백엔드(:4000, --watch) + 프론트엔드(:3000) 동시 실행
npm.cmd run start   # 프로덕션 백엔드(:4000) + 프론트엔드(:3000) 동시 실행
```

`scripts/run-stack.mjs`가 백엔드(`/health` 200 OK 확인)를 먼저 띄운 뒤 프론트엔드를 실행하므로, 기존 KCloud VM `systemd` 서비스(`npm start`)에서도 별도 설정 변경 없이 두 서버 프로세스가 분리 실행됩니다.

### 2. 완전 독립 실행 (별도 서버 · 컨테이너 배포)
- **백엔드 서버**:
  ```powershell
  API_HOST=0.0.0.0 API_PORT=4000 CORS_ORIGIN=https://snowlog.madcamp-kaist.org npm.cmd run start:api
  ```
- **프론트엔드 서버**:
  ```powershell
  BACKEND_URL=https://api.example.com npm.cmd run start:web
  ```

프론트엔드(`src/app/api/[...path]/route.ts`, `src/app/post/[id]/page.tsx`, `src/app/share/[code]/page.tsx`)는 PostgreSQL에 직접 연결하지 않고 모든 데이터·메타데이터·사진 요청을 `BACKEND_URL`로 HTTP 통신합니다.
