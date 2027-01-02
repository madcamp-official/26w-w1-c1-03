# ☃️ Snowlog & 🏖️ Sandlog

> **녹기 전에, 파도 오기 전에 — 우리 동네 눈사람과 바닷가 모래성을 기록하는 계절 도감 지도**
>
> 몰입캠프 26W 1주차 · 1분반 3팀 | KAIST 이승빈 · 성균관대학교 이예섬

**[서비스 열기](https://snowlog.madcamp-kaist.org/)** · [화면 둘러보기](#화면-둘러보기) · [핵심 기능](#핵심-기능) · [예측 모델](#소멸--밀물-예측) · [아키텍처](#아키텍처--기술-스택) · [로컬 실행](#로컬-실행) · [데이터베이스](#데이터베이스) · [API 명세](#api-명세) · [백엔드 문서](docs/backend.md) · [설정 가이드](docs/setup.md)

![Snowlog 메인 피드](docs/home.png)

---

## 프로젝트 소개

**Snowlog & Sandlog**는 금방 녹거나 파도에 쓸려 사라지는 계절의 순간을 사진·위치·시간과 함께 기록하고 공유하는 위치 기반 도감 웹 서비스입니다.

- **❄️ 겨울 (Snowlog)**: 길에서 만난 눈사람을 찍어 올리면 동네 시간별 기상 예보와 현장 조건을 반영해 **예상 녹는 시각**을 계산합니다.
- **🏖️ 여름 (Sandlog)**: 상단 로고를 누르면 여름 바다 모드로 전환되어 바닷가 모래성을 기록하고, 모래 물기와 해변 물때를 바탕으로 **파도가 닿는 시각**을 예측합니다.
- **🚀 가입 없이 바로 체험**: **카카오 로그인**과 7일간 유지되는 **게스트 로그인**을 모두 지원해 누구나 즉시 등록·방문 인증·공유·게시판을 이용할 수 있습니다.

---

## 화면 둘러보기

| ❄️ 겨울 Snowlog | 🏖️ 여름 Sandlog |
| :---: | :---: |
| ![Snowlog 피드](docs/home.png) | ![Sandlog 피드](docs/sandlog.png) |
| **눈사람 폴라로이드 피드 · 그림 ON/OFF · 히어로 인터랙션** | **상단 로고로 전환되는 모래성 바다 도감** |

| 🗺️ 계절 지도 & 근처 쉴 곳 | 🎨 폴라로이드 꾸미기 & 공유 스튜디오 |
| :---: | :---: |
| ![눈사람 마을 지도](docs/map.png) | ![폴라로이드 꾸미기 스튜디오](docs/share.png) |
| **위치 권한 허용 즉시 내 위치 이동 · 사라진 글 제외 · 쉴 곳 핀** | **테이프·손글씨·펜·캐릭터 스티커 16종 · 카톡/인스타 공유** |

| 📋 소통 게시판 (공지 · Q&A · 컴플레인) | 📱 모바일 반응형 하단 탭 바 |
| :---: | :---: |
| ![소통 게시판](docs/board.png) | <img src="docs/mobile.png" alt="모바일 화면" width="260" /> |
| **분류 필터 · 검색 · 글쓰기/답변 · 완료 상태 표시** | **PC는 상단 메뉴 · 모바일 터치 기기는 하단 고정 탭 바** |

---

## 핵심 기능

### 1. 계절 전환 & 인터랙티브 히어로
- 상단 로고 클릭 시 겨울(`Snowlog`)과 여름(`Sandlog`)의 테마·일러스트·데이터·지도가 전환 애니메이션과 함께 바뀝니다.
- 메인 화면의 캐릭터 3인방을 클릭하면 말풍선 대사, 파티클, 코 장식 변경(Sandlog), 3명 모두 클릭 시 파티 이스터에그가 작동합니다.

### 2. 폴라로이드 갤러리 피드 & 인기 순위
- **폴라로이드 보드**: 불규칙하게 처진 마끈 줄과 나무 집게로 걸린 폴라로이드 카드로 게시물을 탐색합니다.
- **그림 ON/OFF 토글**: 피드와 인기 순위 모두에서 손그림 캐릭터 모드와 실제 사진 모드를 자유롭게 전환합니다.
- **추천 혼합 피드**: 기준 위치를 정하면 반경 10km 내 가까운 글과 전국 인기 글을 번갈아 노출합니다.
- **인기 순위**: `좋아요 × 1 + 방문 인증 × 3` 기준으로 **현재 순위 · 역대 전체 · 연도별 순위**를 제공하며, 1위 대형 폴라로이드는 나무 집게 두 개로 고정됩니다.
- **추억관 & 비시즌 표시**: 사라진 게시물은 3일 후 기본 피드·순위에서 내려가 **추억관**으로 이동하며, 비시즌에는 지난 기록도 함께 보여줍니다.

### 3. 지도 탐색 & 근처 쉴 곳
- **위치 권한 즉시 연동**: 브라우저 위치 권한을 허용하면 팝업 대기 중 타임아웃 없이 즉시 **내 위치** 핀을 찍고 내 위치 중심으로 확대합니다.
- **클러스터 & 프로필 핀**: 멀리서는 숫자 클러스터, 확대 시 캐릭터 프로필 핀이 나타나며 이미 사라진 게시물은 지도에서 제외됩니다.
- **근처 쉴 곳 핀**: 확대 시 겨울에는 근처 붕어빵·카페, 여름에는 해변 근처 빙수·카페 위치를 함께 표시합니다.
- **지역 검색**: 지역명을 입력하면 해당 위치로 부드럽게 줌 이동합니다.

### 4. 방문 도장 인증 & 마이페이지
- **이중 방문 인증**: 상세 화면에서 **GPS 인증**(정확한 위치 300m, 대략적 위치 1.5km 이내) 또는 **현장 사진 인증**(동의 후 Google Gemini로 동일 대상·신규 촬영 여부 비교)으로 방문 도장을 남깁니다.
- **마이페이지**: 등록·방문·좋아요 요약 카드와 **방문 연도별 필터**, 게스트 계정 이용 안내를 제공합니다.

### 5. 폴라로이드 꾸미기 & 통합 공유 스튜디오
- 배경 색상, 마스킹 테이프(종류·위치), 손글씨 한 줄, 마커 펜 자유 그리기, 겨울·여름 캐릭터 스티커 16종(녹은/사라짐 버전 포함, 이동·크기·회전·반전)으로 나만의 폴라로이드를 꾸밀 수 있습니다.
- **전용 공유 페이지 (`/share/[code]`)**: 꾸민 폴라로이드를 서버에 스냅샷으로 저장해 OG 미리보기 링크와 원탭 저장·공유 화면을 생성합니다.
- **채널별 공유 최적화**:
  - **카카오톡**: `Kakao.Share.sendDefault`로 꾸민 폴라로이드 카드가 `/share/[code]`로 바로 연결됩니다.
  - **인스타그램 스토리 · DM**: Chrome·Safari 모바일 기본 브라우저에서는 JPEG 파일로 OS 공유 시트를 열어 스토리·DM으로 바로 보내고, 파일 공유를 막는 카카오톡 인앱 브라우저에서는 외부 브라우저(`/share/[code]?via=ig`)로 자동 전환합니다.
  - **기타 채널**: Facebook, WhatsApp, X, 밴드, 이메일, 링크 복사, PNG 저장 및 PC 클립보드 복사를 지원합니다.

### 6. 소통 게시판 (`공지사항` · `Q&A` · `컴플레인`)
- 내비게이션의 **게시판** 탭에서 공지사항(상단 고정), Q&A, 컴플레인 글을 분류별 필터와 키워드 검색으로 볼 수 있습니다.
- 로그인(카카오·게스트) 후 글쓰기·수정·삭제, 답변/댓글 작성, 작성자 완료 표시(`답변 완료` · `처리 완료`)가 가능합니다.

### 7. 사진 · 캐릭터 · 실시간 날씨 배경
- **사진에서 사람 지우기** ([src/ui/retouch.js](src/ui/retouch.js)): 등록 화면에서 켜고 끄는 보정입니다. 브라우저 안에서 MediaPipe로 사람과 발치의 그림자를 찾고([src/lib/people.mjs](src/lib/people.mjs), [src/lib/shadow.mjs](src/lib/shadow.mjs)) [LaMa](public/models/README.md) 모델로 자연스럽게 채워([src/ui/lama.worker.js](src/ui/lama.worker.js)), 사람이 지워진 사진만 Gemini 분석과 저장에 씁니다. 모델을 못 쓰는 기기에서는 주변 조각을 베껴 채웁니다([src/lib/erase.mjs](src/lib/erase.mjs)). 잘못 지운 곳은 손으로 칠해 고칠 수 있습니다.
- **겨울 캐릭터** ([src/lib/snowmoji.mjs](src/lib/snowmoji.mjs)): 사진 속 눈사람 특징을 Gemini가 분석하거나 사용자가 직접 선택해 SVG 캐릭터를 조합합니다.
- **여름 모래성 캐릭터** ([src/lib/noses.mjs](src/lib/noses.mjs)): 표정(`face`)과 코 장식(조약돌·조개·소라·불가사리·체리 등)을 조합해 피드와 지도 핀에 반영합니다.
- **실시간 날씨 배경**: Open-Meteo에서 10km 단위로 현재 날씨(맑음·흐림·비·눈·안개·천둥번개, 낮/밤)를 조회(15분 캐시)해 캐릭터 배경에 표시합니다.

---

## 소멸 · 밀물 예측

### ❄️ 겨울 눈사람 융해 예측 ([src/lib/melt.mjs](src/lib/melt.mjs))
최근 상태 기록 시각(없으면 촬영·제작 시각)부터 시간별로 눈의 증감을 누적 계산합니다.

| 입력 요소 | 반영 내용 |
|---|---|
| 눈사람 | 크기(사람 크기 이상 포함), 단단함, 현재 상태로 초기 눈의 양 추정 |
| 현장 조건 | 양지·반그늘·그늘, 바닥 재질, 주변 구조물, 눈 표면·결빙 상태 |
| 기상 자료 | Open-Meteo 시간별 기온, 지면 온도, 직사광·산란광, 구름, 습도, 이슬점, 바람·돌풍, 비·소나기, 적설·신적설 (과거 92일 + 16일 예보, 15분 캐시) |

### 🌊 여름 모래성 물때 예측 ([src/lib/tide.mjs](src/lib/tide.mjs))
촬영 시점 주변 모래의 물기(`젖음` · `축축함` · `마름`)와 해변 물때 예보(국립해양조사원 KHOA API, 미설정·실패 시 연안 조석 모델 폴백) 및 강수 예보를 바탕으로 다음 밀물이 모래성에 닿는 예상 시각을 계산합니다.

---

## 성능 및 크로스 플랫폼 최적화

- **반응형 내비게이션**: PC 웹에서는 창 폭과 관계없이 메뉴를 **상단 헤더**에 유지하고(701~950px 한 줄 컴팩트, 700px 이하 PC 2단 헤더), 모바일 터치 기기(`<= 700px`)에서만 **하단 고정 탭 바**로 전환합니다.
- **로딩 최적화**: 지도·위치 선택·상세·공유 스튜디오·게시판 `React.lazy` 코드 스플리팅, `next/font/google`(`Gaegu`) 자체 호스팅, `/api/photo/*` 장기 `Cache-Control`, mozjpeg 경량화, 부팅 스켈레톤 적용.
- **60fps 렌더링·스크롤**: 카드 열기 시 불필요한 백그라운드 전체 재조회 제거, 검색 180ms 디바운스, `Hero` 분리·`PolaroidCard` 메모이제이션, `ShareStudio` 오프스크린 캔버스 캐싱 + `requestAnimationFrame` 전경 합성, 집게 그림자 SVG 내장화, 모달 `backdrop-filter` 제거, 지도 눈송이 레이어 격리(`contain: strict`).
- **OS별 대응**: PWA 매니페스트·아이콘, iOS 16px 입력 줌 방지, Windows 스크롤바 밀림 방지(`scrollbar-gutter: stable`), macOS/Android 모달 오버스크롤 차단(`overscroll-behavior: contain`), 터치 hover 고착 방지(`@media (hover: hover)`).

---

## 아키텍처 & 기술 스택

**Next.js 프론트엔드(`:3000`) · 독립 Node.js 백엔드 API 서버(`backend/`, `:4000`) · 독립 Python AI 마이크로서비스(`ai-service/`, `:8000`)**가 물리적으로 분리된 3-티어 폴리글랏 구조입니다. 프론트엔드는 PostgreSQL에 직접 접속하지 않고 `BACKEND_URL`로 HTTP 통신하며, 백엔드는 사진 분석·방문 사진 비교를 Python AI 서버(`AI_SERVICE_URL`)로 위임합니다(Python 미실행 환경에서는 내장 폴백으로 무중단 동작). 상세 내용은 [docs/backend.md](docs/backend.md)를 참고하세요.

```mermaid
flowchart LR
    B["브라우저 · 모바일"] --> FE["Frontend Server (:3000)\nNext.js App Router\nsrc/ui · SSR · /api 프록시"]
    FE -->|"HTTP (BACKEND_URL)"| BE["Backend API Server (:4000)\nNode.js · backend/server.mjs\n/health · CORS · 도메인 라우터"]
    BE --> DB[("PostgreSQL / PGlite")]
    BE --> FS[(".uploads/ JPEG")]
    BE -->|"HTTP (AI_SERVICE_URL)\n미실행 시 자동 폴백"| AI["AI Microservice (:8000)\nPython 3 · ai-service/server.py\n/health · /analyze · /verify-visit"]
    AI --> GM["Google Gemini API"]
```

| 영역 | 기술 |
|---|---|
| Frontend (`:3000`) | Next.js 16 (App Router), React 19, CSS, SSR OG 메타데이터, `/api` HTTP 프록시 |
| Backend (`:4000`) | 독립 Node.js HTTP API 서버(`backend/`), 도메인 라우터(`auth`·`posts`·`board`·`shares`·`photos`), `/health`, CORS |
| AI Service (`:8000`) | 독립 Python 3 마이크로서비스(`ai-service/server.py`, 외부 패키지 의존성 없음), Google Gemini API |
| Database & Storage | PostgreSQL, `pg`, 개발용 PGlite, 로컬 JPEG 파일(`.uploads/`) |
| Map | MapLibre GL JS + OpenFreeMap (WebGL 미지원 시 Leaflet 폴백) |
| Media & Share | `sharp`, `exifr`, HTML5 Canvas, Web Share API, Kakao Share SDK |
| Weather & Tide | Open-Meteo API, 국립해양조사원(KHOA) 조위 API + 연안 조석 모델 |
| Auth | Kakao OAuth · 행정구역 API, Guest 세션 로그인(7일 유지) |

---

## 로컬 실행

Node.js 22+ (24에서 검증) 환경에서 터미널 2개를 사용합니다. 카카오·Gemini 키가 없어도 **게스트 로그인**으로 모든 기본 기능을 확인할 수 있습니다.

```sh
git clone https://github.com/madcamp-official/26w-w1-c1-03.git
cd 26w-w1-c1-03
```

**터미널 1 — 의존성 설치 및 개발용 DB(PGlite) 실행**
```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd run db:start
```

**터미널 2 — 마이그레이션(초기 실사·게시판 시드 포함) 및 3-서버 통합 실행**
```powershell
npm.cmd run db:migrate
npm.cmd run dev
```

> `npm run dev` / `npm start`는 Python 감지 시 **AI 서버(`:8000`) → 백엔드(`:4000`) → 프론트엔드(`:3000`)** 순으로 헬스체크 후 자동 기동합니다. 각 서버를 별도 터미널·서버에서 독립 실행할 수도 있습니다.
> ```powershell
> npm.cmd run dev:ai    # Python AI 마이크로서비스 (:8000)
> npm.cmd run dev:api   # Node.js 백엔드 API 서버 (:4000)
> npm.cmd run dev:web   # Next.js 프론트엔드 서버 (:3000)
> ```
> 운영 독립 배포용 스크립트: `npm run start:ai` · `npm run start:api` · `npm run start:web`

- [http://localhost:3000](http://localhost:3000)에서 **로그인 → 게스트로 시작하기**로 바로 시작할 수 있습니다.
- `.env`의 `BASE_URL`이 실제 접속 주소와 일치해야 저장·공유 요청이 정상 동작합니다. 외부 PostgreSQL을 사용할 때는 `DATABASE_URL`을 설정하고 `db:start`를 생략하세요. 키 설정과 운영 가이드는 [docs/setup.md](docs/setup.md)에 정리되어 있습니다.

## 자동 배포

운영 서비스([https://snowlog.madcamp-kaist.org/](https://snowlog.madcamp-kaist.org/))는 KCloud VM + Cloudflare Tunnel로 HTTPS 공개됩니다. `main`에 PR이 병합되면 약 1분 간격으로 서버가 `npm ci` → `npm test` → `npm run build` → `npm run db:migrate`를 실행해 자동 배포합니다.

---

## 데이터베이스

[011_board.sql](db/migrations/011_board.sql) 기준 서비스 테이블 **14개**, 조회용 뷰 **1개**(`feed`), 마이그레이션 이력 테이블 **1개**(`schema_migrations`)로 구성됩니다.

```mermaid
erDiagram
    users ||--o{ sessions : authenticates
    users ||--o{ snowmen : creates
    users ||--o{ visits : visits
    snowmen ||--o{ visits : receives
    users |o--o{ status_logs : records
    users ||--o{ comments : writes
    users ||--o{ likes : gives
    snowmen ||--o{ comments : receives
    snowmen ||--o{ likes : receives
    snowmen ||--o{ status_logs : tracks
    snowmen ||--o{ photos : contains
    status_logs |o--o{ photos : attaches
    snowmen ||--o{ ai_analyses : has
    photos |o--o{ ai_analyses : informs
    snowmen ||--o{ survival_predictions : has
    snowmen ||--o{ shares : snapshots
    users |o--o{ board_posts : writes
    board_posts ||--o{ board_replies : has
    users |o--o{ board_replies : replies
```

> `weather_cache`는 좌표를 0.01도 격자로 반올림해 여러 게시물이 공유하는 독립 기상 캐시 테이블입니다.

<details>
<summary>전체 테이블 컬럼 및 마이그레이션 이력 (001 ~ 011)</summary>

| 테이블 | 기본 키 | 주요 컬럼 |
|---|---|---|
| `users` | `id bigint` | `kakao_id text`, `nickname text`, `profile_image_url text?`, `created_at timestamptz` |
| `sessions` | `token uuid` | `user_id bigint`, `expires timestamptz` |
| `snowmen` | `id bigint` | `user_id bigint`, `season text`, `name text`, `description text`, `is_maker boolean`, `source text`, `instagram_url text?`, `latitude double precision`, `longitude double precision`, `location_source text`, `location_visibility text`, `address text?`, `sido text?`, `sigungu text?`, `height_cm integer?`, `diameter_cm integer?`, `snow_hardness text?`, `sun real`, `shape text`, `site jsonb`, `shore jsonb`, `status text`, `made_at timestamptz`, `gone_at timestamptz?`, `created_at timestamptz`, `updated_at timestamptz` |
| `photos` | `id bigint` | `snowman_id bigint`, `status_log_id bigint?`, `image_url text`, `traits jsonb?`, `created_at timestamptz` |
| `visits` | `snowman_id, user_id` | `created_at timestamptz` |
| `status_logs` | `id bigint` | `snowman_id bigint`, `user_id bigint?`, `status text`, `note text`, `observed_at timestamptz` |
| `likes` | `snowman_id, user_id` | `created_at timestamptz` |
| `comments` | `id bigint` | `snowman_id bigint`, `user_id bigint`, `content text`, `created_at timestamptz` |
| `ai_analyses` | `id bigint` | `snowman_id bigint`, `photo_id bigint?`, `height_cm integer?`, `shape text?`, `surroundings text?`, `sun_exposure text?`, `detected_status text?`, `raw_response jsonb?`, `created_at timestamptz` |
| `survival_predictions` | `id bigint` | `snowman_id bigint`, `predicted_gone_at timestamptz?`, `model_version text`, `weather_at timestamptz?`, `created_at timestamptz` |
| `weather_cache` | `grid_lat, grid_lng, forecast_at` | `temperature_c real`, `solar_radiation real?`, `wind_speed_ms real?`, `humidity_pct real?`, `precipitation_mm real?`, `rain_mm real?`, `snowfall_cm real?`, `conditions jsonb?`, `fetched_at timestamptz` |
| `shares` | `code text` | `snowman_id bigint`, `image_url text`, `memo text`, `created_at timestamptz` |
| `board_posts` | `id bigint` | `user_id bigint?`, `category text`, `title text`, `content text`, `pinned boolean`, `resolved boolean`, `created_at timestamptz`, `updated_at timestamptz` |
| `board_replies` | `id bigint` | `post_id bigint`, `user_id bigint?`, `content text`, `created_at timestamptz` |
| `schema_migrations` | `name text` | `applied_at timestamptz` |

**마이그레이션 파일**
- [001_init.sql](db/migrations/001_init.sql) — 초기 테이블
- [002_app.sql](db/migrations/002_app.sql) — 세션, 햇빛·형태, `feed` 뷰
- [003_melt.sql](db/migrations/003_melt.sql) — 몸통 지름, 강우·신적설, 예측 인덱스
- [004_site.sql](db/migrations/004_site.sql) — 현장 조건(`site`)·기상 상세(`conditions`) JSONB
- [006_traits.sql](db/migrations/006_traits.sql) — 대표 사진 캐릭터 특징(`traits`)
- [007_visits.sql](db/migrations/007_visits.sql) — 방문 도장(`visits`)
- [008_season.sql](db/migrations/008_season.sql) — 계절(`season`) 및 모래성 정보(`shore`)
- [009_photo_dumps.sql](db/migrations/009_photo_dumps.sql) — 겨울·여름 실사 덤프 12건 시드
- [010_shares.sql](db/migrations/010_shares.sql) — 꾸민 폴라로이드 공유 스냅샷(`shares`)
- [011_board.sql](db/migrations/011_board.sql) — 공지·Q&A·컴플레인 게시판(`board_posts`, `board_replies`)

</details>

---

## API 명세

| 분류 | Method | Endpoint | 설명 | 인증 |
|---|---|---|---|---|
| 헬스체크 | GET | `:4000/health`, `:8000/health` | Node.js 백엔드·Python AI 마이크로서비스 상태 확인 | 공개 |
| 인증 | GET | `/api/me` | 로그인 상태, `guest` 여부, 연도 목록, 내 기록 요약(`myStats`) | 선택 |
| 인증 | GET | `/api/auth/kakao`, `/api/auth/kakao/callback` | 카카오 OAuth 로그인 | 공개 |
| 인증 | POST | `/api/guest` | 게스트 계정 생성 및 로그인(선택 닉네임, 7일 세션) | 공개 |
| 인증 | POST | `/api/demo`, `/api/logout` | 개발용 체험 로그인, 로그아웃 | 로그아웃만 |
| 게시물 | GET / POST | `/api/posts` | 피드·지도·인기 순위·추억관 조회, 눈사람·모래성 등록 | 조회 공개 / 등록 필요 |
| 게시물 | GET / PUT / DELETE | `/api/posts/:id` | 상세 조회, 수정·삭제(작성자) | 조회 공개 / 변경 작성자 |
| 반응·방문 | POST | `/api/posts/:id/like`, `comment`, `visit`, `history` | 좋아요, 댓글, GPS/사진 방문 인증, 상태 변화 기록 | 필요 |
| 예측·날씨 | POST / GET | `/api/preview`, `/api/countdown`, `/api/forecast/:id`, `/api/sky` | 등록 전 예측, 카드 남은 시간, 상세 예측, 실시간 날씨 배경 | preview만 필요 |
| AI·지역 | POST / GET | `/api/analyze`, `/api/area` | Gemini 사진 특징 분석, 좌표→행정구역 조회 | 필요 |
| 공유·사진 | POST / GET | `/api/shares`, `/api/shares/:code`, `/api/photo/{posts,history,art,pin,share}/:id` | 폴라로이드 공유 스냅샷 발급·메타데이터 조회 및 이미지 제공 | 공개 |
| 게시판 | GET / POST | `/api/board` | 공지·Q&A·컴플레인 목록/검색, 게시글 작성 | 조회 공개 / 작성 필요 |
| 게시판 | GET / PUT / DELETE | `/api/board/:id` | 상세 조회, 수정·완료 표시·삭제(작성자) | 조회 공개 / 변경 작성자 |
| 게시판 | POST / DELETE | `/api/board/:id/reply`, `/api/board/:id/reply/:replyId` | 답변·댓글 등록 및 삭제(작성자) | 필요 |

---

## 검증

- `npm test` — 융해·물때 예측, 계절 전환, 일러스트, 추천 혼합, 캐릭터·코 조합, 날씨 배경, 방문 인증, 근처 쉴 곳 등 **34개 Node.js 단위 테스트**
- `python -m unittest discover -s ai-service -v` — Python AI 마이크로서비스 분석·방문 비교 **5개 단위 테스트**
- `npm run lint` — ESLint 정적 검사
- `npm run build` — TypeScript 타입 검사 및 Next.js 프로덕션 빌드
- `npm run test:api` — 로컬 개발 서버 API 스모크 테스트 ([scripts/smoke.mjs](scripts/smoke.mjs))
