# Backend & AI Microservice Architecture

Snowlog & Sandlog는 **프론트엔드(Next.js, `:3000`) · 백엔드 API 서버(Node.js, `:4000`) · AI 마이크로서비스(Python, `:8000`)**가 물리적으로 분리된 3-티어 폴리글랏 아키텍처로 동작합니다.

```mermaid
flowchart LR
    B["Browser / Mobile"] --> FE["Frontend Server (:3000)\nNext.js App Router\nsrc/ui · SSR · /api 프록시"]
    FE -->|"HTTP (BACKEND_URL)"| BE["Backend API Server (:4000)\nNode.js · backend/server.mjs\n/health · CORS · 도메인 라우터"]
    BE --> DB[("PostgreSQL / PGlite")]
    BE --> FS[(".uploads/ JPEG")]
    BE -->|"HTTP (AI_SERVICE_URL)\n미실행 시 자동 폴백"| AI["AI Microservice (:8000)\nPython 3 · ai-service/server.py\n/health · /analyze · /verify-visit"]
    AI --> GM["Google Gemini API"]
```

## 디렉터리 구조

### 1. 백엔드 API 서버 (`backend/`, Node.js `:4000`)
- `backend/server.mjs` — 독립 HTTP 서버 진입점(`API_HOST`, `API_PORT`), CORS 처리, 10MB 본문 제한, 우아한 종료
- `backend/router.mjs` — `GET /health` 헬스체크, CSRF `Origin` 검증, 도메인 라우터 분기(Next.js 의존성 없음)
- `backend/core.mjs` — 표준 Web `Response`/쿠키 직렬화, 세션 조회, 사진 변환, 공통 에러 처리
- `backend/ai-client.mjs` — Python AI 서비스(`AI_SERVICE_URL`) HTTP 호출 + 미실행 시 자동 폴백
- `backend/db.mjs` — PostgreSQL `pg` 커넥션 풀
- `backend/routes/` — `auth.mjs`, `posts.mjs`, `shares.mjs`, `photos.mjs`, `board.mjs`

### 2. AI 마이크로서비스 (`ai-service/`, Python 3 `:8000`)
- `ai-service/server.py` — 외부 pip 패키지 의존성 없이 Python 표준 라이브러리(`ThreadingHTTPServer`, `urllib.request`)만으로 동작하는 독립 AI 서버
  - `GET /health` — 실행 상태, Python 버전, Gemini 키·모델 상태 확인
  - `POST /analyze` — 눈사람/모래성 사진 판별 및 크기·햇빛·물기·캐릭터 특징 추출
  - `POST /verify-visit` — 등록 사진과 현장 방문 사진 동일 대상·독립 촬영 비교
- `ai-service/test_server.py` — Python `unittest` 단위 테스트 (`python -m unittest discover -s ai-service -v`)

## 실행 방법

### 1. 통합 실행 (단일 VM · 로컬 기본)
```powershell
npm.cmd run dev     # Python AI(:8000) + Node 백엔드(:4000) + Next 프론트(:3000)
npm.cmd run start   # 프로덕션 3-프로세스 자동 기동 (Python 미설치 환경에서는 백엔드 내장 폴백)
```

`scripts/run-stack.mjs`가 Python 감지 시 AI 서버(`:8000`) → 백엔드(`:4000`) → 프론트엔드(`:3000`) 순서로 헬스체크 후 기동하므로, 기존 KCloud VM `systemd` 서비스(`npm start`)와 100% 무중단 호환됩니다.

### 2. 완전 독립 실행 (별도 서버 · 컨테이너 배포)
```powershell
npm.cmd run start:ai    # Python AI 마이크로서비스 (:8000)
npm.cmd run start:api   # Node.js 백엔드 API 서버 (:4000)
npm.cmd run start:web   # Next.js 프론트엔드 서버 (:3000)
```
