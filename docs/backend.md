# Backend & AI Microservice Architecture

Snowlog & Sandlog는 **프론트엔드(Next.js, `:3000`) · 백엔드 API 서버(Node.js, `:4000`) · AI 마이크로서비스(Python 3, `:8000`)**가 별도 OS 프로세스로 분리되어 HTTP 통신하는 3-티어 폴리글랏 아키텍처로 동작합니다.

![현재 실서버 3계층 아키텍처](architecture.png)

## 디렉터리 구조

### 1. 프론트엔드 · 자동 기동 브리지 (`src/`)
- `src/instrumentation.ts` / `src/lib/auto-services.ts` — 프로덕션 `next start (:3000)` 기동 시 `:4000`(Node.js)과 `:8000`(Python 3)이 아직 떠 있지 않으면 별도 OS 프로세스로 자동 기동하고, 종료(`SIGTERM`/`SIGINT`/`exit`) 시 함께 정리합니다. 부팅 시 256비트 1회성 랜덤 토큰(`API_INTERNAL_TOKEN`, `AI_INTERNAL_TOKEN`)을 자동 발급해 내부 통신을 상호 인증합니다.
- `src/app/api/[...path]/route.ts` — 허용 헤더 화이트리스트 기반 `/api` HTTP 프록시 (최대 10MB 바디 제한, 클라이언트 IP 헤더 전달)
- `src/lib/backend-client.ts` — `BACKEND_URL`로 `X-Snowlog-Internal` 토큰을 실어 HTTP 전달하며, `:4000` 장애 시 `backend/router.mjs`를 인프로세스로 즉시 폴백합니다.

### 2. 백엔드 API 서버 (`backend/`, Node.js `:4000`)
- `backend/server.mjs` — 독립 HTTP 서버 진입점(`API_HOST`, `API_PORT`), `dns.setDefaultResultOrder("ipv4first")`, `API_INTERNAL_TOKEN` 상수시간(`timingSafeEqual`) 검증, CORS, 10MB 바디 제한, Slowloris 타임아웃, 1KB 이상 JSON gzip 압축, 우아한 종료
- `backend/router.mjs` — 내부 `GET /health` 및 외부 `GET /api/health`(익명 최소 응답 `{ ok: true }`, 매니저 세션에만 상세 진단 공개), CSRF `Origin` 검증, IP·계정·AI 쿼터·GET 열거 다층 Rate Limit, 도메인 라우터 분기(Next.js 의존성 없음)
- `backend/core.mjs` — 표준 Web `Response`/쿠키 직렬화, 세션 조회, `scrypt` 비밀번호 검증(`DUMMY_PASSWORD_HASH` 타이밍 공격 방지), 키·IP 기반 Rate Limit, `sharp` 사진 변환(`sharp.cache` 상한), 비시즌·연도 메타 캐시
- `backend/ai-client.mjs` — Python AI 서비스(`AI_SERVICE_URL`)에 `X-Internal-Token`으로 HTTP 호출 + 미실행 시 내장 Gemini 폴백
- `backend/db.mjs` — PostgreSQL `pg` 커넥션 풀
- `backend/routes/` — `auth.mjs`(카카오·일반·게스트·계정 설정·알림·역지오코딩·장소 검색), `posts.mjs`(피드·통합 검색·지도·순위·예측·방문·댓글), `board.mjs`(공지·Q&A·컴플레인), `reports.mjs`(신고 접수·매니저 신고 관리함), `shares.mjs`(64비트 공유 코드·30일/500건 자동 정리), `photos.mjs`(원본·썸네일·LRU 캐시·ETag)

### 3. AI 마이크로서비스 (`ai-service/`, Python 3 `:8000`)
- `ai-service/server.py` — 외부 pip 패키지 의존성 없이 Python 표준 라이브러리(`ThreadingHTTPServer`, `urllib.request`)만으로 동작하는 독립 AI 서버 (`AI_INTERNAL_TOKEN` `hmac.compare_digest` 검증)
  - `GET /health` — 실행 상태, Python 버전, Gemini 키·모델 상태 확인
  - `POST /analyze` — 눈사람/모래성 사진 판별 및 크기·햇빛·물기·캐릭터 특징(JSON) 추출
  - `POST /verify-visit` — 등록 사진과 현장 방문 사진 동일 대상·독립 촬영 비교
- `ai-service/test_server.py` — Python `unittest` 단위 테스트 (`python -m unittest discover -s ai-service -v`)

## 실행 방법

### 1. 통합 실행 (로컬 개발 · 단일 VM 운영)
```powershell
npm.cmd run dev     # Python AI(:8000) + Node 백엔드(:4000) + Next 프론트(:3000)
npm.cmd run start   # 프로덕션 3-프로세스 통합 기동 (scripts/run-stack.mjs)
```

- KCloud 운영 VM처럼 `systemd`가 `next start (:3000)`만 단독 실행하는 환경에서도 `src/instrumentation.ts`가 `:4000`과 `:8000`을 자동 분리 기동하므로 별도 서비스 유닛 수정 없이 실제 3계층 분리로 동작합니다.

### 2. 완전 독립 실행 (별도 서버 · 컨테이너 배포)
```powershell
npm.cmd run start:ai    # Python AI 마이크로서비스 (:8000)
npm.cmd run start:api   # Node.js 백엔드 API 서버 (:4000)
npm.cmd run start:web   # Next.js 프론트엔드 서버 (:3000)
```
별도 호스트로 띄울 때는 동일한 `API_INTERNAL_TOKEN`·`AI_INTERNAL_TOKEN` 환경 변수를 공유해 내부 통신을 보호하세요.
