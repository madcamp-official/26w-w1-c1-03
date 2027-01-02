# ☃️ Snowlog & 🏖️ Sandlog

> **녹기 전에, 파도 오기 전에 — 우리 동네 눈사람과 바닷가 모래성을 기록하는 계절 도감 지도**
>
> 몰입캠프 26W 1주차 · 1분반 3팀 | KAIST 이승빈 · 성균관대학교 이예섬

**[서비스 바로가기](https://snowlog.madcamp-kaist.org/)** · [핵심 기능](#핵심-기능) · [예측 모델](#소멸--밀물-예측) · [성능·UX 최적화](#성능-및-크로스-플랫폼-최적화) · [로컬 실행](#로컬-실행) · [자동 배포](#자동-배포) · [데이터베이스](#데이터베이스) · [API 명세](#api-명세) · [설정 가이드](docs/setup.md)

![Snowlog 피드 미리보기](docs/home.png)

---

## 프로젝트 소개

**Snowlog & Sandlog**는 금방 사라지는 계절의 순간을 사진·위치·시간과 함께 기록하고 공유하는 위치 기반 웹 서비스입니다.

- **겨울 (Snowlog)**: 길에서 만난 눈사람을 찍어 올리면 동네 기상 예보와 현장 조건을 반영해 **예상 녹는 시각**을 계산해 줍니다.
- **여름 (Sandlog)**: 상단 로고를 눌러 계절을 바꾸면 바닷가 모래성을 기록하고, 모래 물기와 해변 물때를 바탕으로 **파도가 닿는 시각**을 예측합니다.
- **가입 부담 없는 체험**: **카카오 로그인**과 별도 가입 없는 **게스트 로그인**(7일 유지)을 모두 지원해 누구나 바로 등록·방문 인증·공유·게시판을 체험할 수 있습니다.

[추천 피드](docs/near.png) · [겨울 지도](docs/winter.png) · [내 위치](docs/globe.png) · [확대 화면](docs/zoom.png) · [모바일 화면](docs/mobile.png)

---

## 핵심 기능

### 1. 두 계절 전환 & 인터랙티브 히어로
- 상단 로고를 클릭하면 전환 애니메이션과 함께 겨울(`Snowlog`)과 여름(`Sandlog`) 테마·데이터·지도가 바뀝니다.
- 첫 화면의 손그림 캐릭터 3인방을 누르면 말풍선 대사, 파티클 효과, 코 장식 변경(Sandlog), 3명 모두 눌렀을 때의 파티 이스터에그가 반응합니다.

### 2. 폴라로이드 갤러리 피드 & 인기 순위
- **폴라로이드 보드**: 불규칙하게 처진 마끈 줄과 나무 집게로 걸린 폴라로이드 카드로 게시물을 감상합니다.
- **그림 ON/OFF 토글**: 피드와 인기 순위 모두에서 손그림 캐릭터 모드와 실제 사진 모드를 자유롭게 전환할 수 있습니다.
- **추천 혼합 피드**: 기준 위치를 정하면 반경 10km 내 가까운 글과 전국 인기 글을 번갈아 배치합니다.
- **인기 순위**: `좋아요 × 1 + 방문 인증 × 3` 점수로 **현재 순위 · 역대 전체 · 연도별 순위**를 제공하며, 1위 대형 폴라로이드는 나무 집게 두 개로 강조합니다.
- **추억관 & 비시즌 자동 표시**: 사라진(녹거나 무너진) 게시물은 3일 후 기본 피드·순위에서 내려가 **추억관**으로 이동하며, 비시즌에는 지난 기록도 함께 표시됩니다.

### 3. 지도 탐색 & 근처 쉴 곳
- **위치 권한 즉시 연동**: 위치 권한을 허용하면 팝업 대기 중 타임아웃 없이 즉시 **내 위치** 핀(스노글로브/튜브)을 찍고 내 위치 중심으로 확대합니다.
- **클러스터 & 프로필 핀**: 멀리서는 숫자 클러스터로 모아 보고, 확대하면 캐릭터 프로필 핀이 나타납니다. 이미 사라진 게시물은 지도에서 자동으로 제외됩니다.
- **근처 쉴 곳 핀**: 확대 시 겨울에는 주변 붕어빵·카페, 여름에는 해변 근처 빙수·카페를 함께 안내합니다.
- **지역 검색**: 지역명을 검색하면 목록을 숨기지 않고 해당 위치로 부드럽게 줌 이동합니다.

### 4. 방문 도장 인증 & 마이페이지
- **이중 방문 인증**: 상세 화면에서 **GPS 인증**(정확한 위치 300m, 대략적 위치 1.5km 이내) 또는 **현장 사진 인증**(동의 후 Google Gemini로 동일 대상·신규 촬영 여부 비교)으로 방문 도장을 받을 수 있습니다.
- **마이페이지**: 내가 등록한 글, 방문한 곳, 좋아요한 글 요약 카드와 **방문 연도별 필터**를 제공합니다.

### 5. 폴라로이드 꾸미기 & 통합 공유 스튜디오
- 상세 화면의 **폴라로이드 공유**에서 배경 색상, 마스킹 테이프(종류·위치), 손글씨 한 줄, 마커 펜 자유 그리기, 겨울·여름 캐릭터 스티커 16종(녹은/사라짐 버전 포함, 드래그 이동·크기·회전·반전)으로 꾸밀 수 있습니다.
- **전용 공유 페이지 (`/share/[code]`)**: 꾸민 폴라로이드를 서버에 스냅샷으로 저장해 짧은 링크와 OG 미리보기 이미지, 원탭 저장·공유 화면을 제공합니다.
- **채널별 최적화 공유**:
  - **카카오톡**: `Kakao.Share.sendDefault`로 꾸민 폴라로이드 카드가 `/share/[code]`로 연결됩니다.
  - **인스타그램 스토리 · DM**: 모바일 기본 브라우저(Chrome·Safari)에서는 JPEG 파일로 OS 공유 시트를 바로 열어 스토리·DM으로 전달하고, 파일 공유를 막는 카카오톡 인앱 브라우저에서는 외부 브라우저(`/share/[code]?via=ig`)로 자동 전환합니다.
  - **그 외**: Facebook, WhatsApp, X, 밴드, 이메일, 링크 복사, PNG 저장 및 PC 클립보드 복사를 지원합니다.

### 6. 소통 게시판 (`공지사항` · `Q&A` · `컴플레인`)
- 내비게이션의 **게시판** 탭에서 공지사항, 질문(Q&A), 불편 신고·개선 요청(컴플레인)을 카테고리별 필터와 키워드 검색으로 모아 볼 수 있습니다.
- 카카오 또는 게스트 로그인 후 글 작성·수정·삭제, 답변/댓글 작성, 작성자 완료 표시(`답변 완료` · `처리 완료`)가 가능합니다.

### 7. 사진 · 캐릭터 · 실시간 날씨 배경
- **겨울 캐릭터 조합** ([src/lib/snowmoji.mjs](src/lib/snowmoji.mjs)): 사진 속 눈사람 모양·표정·모자·목도리·옷·소품을 Gemini가 분석하거나 사용자가 직접 골라 SVG 캐릭터를 조합합니다. 특징이 없는 사진은 Sharp + SVG 자체 변환을 사용합니다.
- **여름 모래성 캐릭터** ([src/lib/noses.mjs](src/lib/noses.mjs)): 표정(`face`)과 코 장식(조약돌·조개·소라·불가사리·체리 등)을 조합해 피드와 지도 핀에 반영합니다.
- **실시간 날씨 배경**: Open-Meteo에서 10km 단위로 현재 날씨(맑음·흐림·비·눈·안개·천둥번개, 낮/밤)를 조회(15분 캐시)해 캐릭터 배경에 반영합니다.

---

## 소멸 · 밀물 예측

### ❄️ 겨울 눈사람 융해 예측 ([src/lib/melt.mjs](src/lib/melt.mjs))
최근 상태 기록 시각(없으면 촬영·제작 시각)부터 시간별로 눈의 증감을 누적합니다.

| 입력 요소 | 반영 내용 |
|---|---|
| 눈사람 | 크기(사람 크기 이상 옵션 포함), 단단함, 현재 상태로 초기 눈의 양 추정 |
| 현장 조건 | 양지·반그늘·그늘, 바닥 재질, 주변 구조물, 눈 표면·결빙 상태 |
| 기상 자료 | Open-Meteo 시간별 기온, 지면 온도, 직사광·산란광, 구름, 습도, 이슬점, 바람·돌풍, 비·소나기, 적설·신적설 (과거 최대 92일 + 16일 예보, 15분 격자 캐시) |

> 예상 시각이 지나더라도 게시물 상태는 자동으로 바뀌지 않으며, 현장 방문자가 직접 상태와 사진을 기록할 수 있습니다.

### 🌊 여름 모래성 물때 예측 ([src/lib/tide.mjs](src/lib/tide.mjs))
촬영 시점의 주변 모래 물기(`젖음` · `축축함` · `마름`)와 해변 물때 예보(국립해양조사원 KHOA API, 미설정·실패 시 연안 조석 모델 폴백) 및 강수 예보를 합쳐 다음 밀물이 모래성에 닿는 예상 시간대를 계산합니다.

---

## 성능 및 크로스 플랫폼 최적화

- **반응형 내비게이션**: PC 웹에서는 창 너비와 관계없이 메뉴를 **상단 헤더**에 유지하고(701~950px 한 줄 컴팩트, 700px 이하 PC 2단 헤더), 모바일 터치 기기(`<= 700px`)에서만 엄지 조작이 편한 **하단 고정 탭 바**로 전환합니다.
- **초기 로딩 경량화**: 지도(`Map`), 위치 선택(`FeedLocation`), 상세(`Detail`), 공유 스튜디오(`ShareStudio`), 게시판(`Board`)을 `React.lazy`로 코드 스플리팅하고, `next/font/google`(`Gaegu`) 자체 호스팅, `/api/photo/*` 장기 캐시 헤더, mozjpeg 샘플 경량화, 부팅 스켈레톤을 적용했습니다.
- **60fps 렌더링·스크롤 최적화**:
  - 카드 열기 시 불필요한 백그라운드 전체 피드 재조회 제거, 검색 입력 180ms 디바운스, `Hero` 분리 및 `PolaroidCard` 메모이제이션
  - `ShareStudio` 오프스크린 캔버스 캐싱 + `requestAnimationFrame` 전경 합성으로 스티커 드래그·펜 그리기 60fps 유지
  - 나무 집게 `drop-shadow` SVG 내장화, 모달 `backdrop-filter` 제거, 지도 눈송이 레이어 격리(`contain: strict`) 및 개수 상한 조절
- **OS별 사용감 대응**: PWA 매니페스트·아이콘, iOS 16px 입력 줌 방지, Windows 스크롤바 밀림 방지(`scrollbar-gutter: stable`), macOS/Android 모달 오버스크롤 차단(`overscroll-behavior: contain`), 터치 hover 고착 방지(`@media (hover: hover)`).

---

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| Frontend & API | Next.js 16 (App Router), React 19, CSS, Node.js Route Handlers |
| Database & Storage | PostgreSQL, `pg`, 개발용 PGlite, 로컬 JPEG 파일(`.uploads/`) |
| Map | MapLibre GL JS + OpenFreeMap (WebGL 미지원 시 Leaflet 자동 폴백) |
| Media & Share | `sharp`, `exifr`, HTML5 Canvas, Web Share API, Kakao Share SDK |
| Weather & Tide | Open-Meteo API, 국립해양조사원(KHOA) 조위 API + 조석 모델 |
| External Auth & AI | Kakao OAuth · 로컬 행정구역 API, Google Gemini (사진 분석 · 방문 비교) |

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

**터미널 2 — 마이그레이션(초기 실사·게시판 시드 포함) 및 앱 실행**
```powershell
npm.cmd run db:migrate
npm.cmd run dev
```

- [http://localhost:3000](http://localhost:3000)에서 **로그인 → 게스트로 시작하기**로 바로 이용할 수 있습니다.
- `.env`의 `BASE_URL`이 실제 접속 주소와 일치해야 저장·공유 요청이 정상 동작합니다.
- 외부 PostgreSQL을 쓰면 `DATABASE_URL`을 설정하고 `db:start`를 생략합니다. 키 설정은 [설정 가이드](docs/setup.md)를 참고하세요.

---

## 자동 배포

운영 서비스([https://snowlog.madcamp-kaist.org/](https://snowlog.madcamp-kaist.org/))는 KCloud VM + Cloudflare Tunnel로 HTTPS 공개됩니다.

- 기능 브랜치에서 개발 후 `main`으로 PR을 병합하면 서버 타이머가 약 1분 간격으로 변경을 감지해 `npm ci` → `npm test` → `npm run build` → `npm run db:migrate` 순으로 자동 배포합니다.
- 카카오톡 공유 카드 링크 이동을 위해 카카오 디벨로퍼스(`앱 > 제품 링크 관리 > 웹 도메인`)에 운영 도메인을 등록해 두어야 합니다.
- 상세 운영·장애 확인 방법은 [docs/setup.md](docs/setup.md#자동-배포-확인)에 정리되어 있습니다.

---

## 데이터베이스

[011_board.sql](db/migrations/011_board.sql) 기준 서비스 테이블 **14개**, 조회용 뷰 **1개**(`feed`), 마이그레이션 이력 테이블 **1개**(`schema_migrations`)로 구성됩니다.

### ERD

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

> `weather_cache`는 좌표를 0.01도 격자로 반올림해 여러 게시물이 공유하는 독립 캐시 테이블입니다.

### 컬럼 사전

<details>
<summary>전체 테이블 컬럼 및 PostgreSQL 타입 보기</summary>

`?`는 NULL 허용 컬럼입니다.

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

</details>

### 마이그레이션 이력

| 파일 | 변경 내용 |
|---|---|
| [001_init.sql](db/migrations/001_init.sql) | 기본 테이블(`users`, `snowmen`, `photos`, `status_logs`, `comments`, `likes`, `ai_analyses`, `survival_predictions`, `weather_cache`) 생성 |
| [002_app.sql](db/migrations/002_app.sql) | `sessions`, 햇빛·형태 컬럼, `feed` 뷰 추가 |
| [003_melt.sql](db/migrations/003_melt.sql) | 몸통 지름, 강우·신적설, 예측 인덱스 추가 |
| [004_site.sql](db/migrations/004_site.sql) | 현장 조건(`site`) 및 시간별 기상 상세(`conditions`) JSONB 추가 |
| [006_traits.sql](db/migrations/006_traits.sql) | 대표 사진 캐릭터 특징(`traits` JSONB) 추가 |
| [007_visits.sql](db/migrations/007_visits.sql) | 방문 도장(`visits`) 테이블 및 인덱스 추가 |
| [008_season.sql](db/migrations/008_season.sql) | 계절(`season`: `winter`/`summer`) 및 모래성 정보(`shore` JSONB) 추가 |
| [009_photo_dumps.sql](db/migrations/009_photo_dumps.sql) | 가짜 예시 정리 및 겨울·여름 실사 덤프 12건 시드 |
| [010_shares.sql](db/migrations/010_shares.sql) | 꾸민 폴라로이드 공유 스냅샷(`shares`) 테이블 추가 |
| [011_board.sql](db/migrations/011_board.sql) | 공지사항·Q&A·컴플레인 게시판(`board_posts`, `board_replies`) 및 초기 안내 글 시드 |

다음 스키마 변경은 `012_*.sql`로 추가하며 [scripts/db-migrate.mjs](scripts/db-migrate.mjs)가 미적용 파일만 트랜잭션으로 실행합니다.

---

## API 명세

| 분류 | Method | Endpoint | 설명 | 인증 |
|---|---|---|---|---|
| 인증 | GET | `/api/me` | 로그인 상태, `guest` 여부, 연도 목록, 내 기록 요약(`myStats`) | 선택 |
| 인증 | GET | `/api/auth/kakao`, `/api/auth/kakao/callback` | 카카오 OAuth 로그인 | 공개 |
| 인증 | POST | `/api/guest` | 게스트 계정 생성 및 로그인(선택 닉네임, 7일 세션) | 공개 |
| 인증 | POST | `/api/demo`, `/api/logout` | 개발용 체험 로그인, 로그아웃 | 로그아웃만 |
| 게시물 | GET | `/api/posts` | 피드, 지도 범위(`bounds`), 인기 순위(`period`), 추억관 조회 | 선택 |
| 게시물 | POST | `/api/posts` | 눈사람·모래성 등록 | 필요 |
| 게시물 | GET / PUT / DELETE | `/api/posts/:id` | 게시물 상세 조회, 수정·삭제(작성자) | 조회 공개 / 변경 작성자 |
| 반응 | POST | `/api/posts/:id/like`, `/api/posts/:id/comment` | 좋아요 토글, 댓글 등록 | 필요 |
| 방문 | POST | `/api/posts/:id/visit` | GPS 또는 Gemini 현장 사진 방문 도장 인증·취소 | 필요 |
| 이력 | POST | `/api/posts/:id/history` | 상태 변화(생존/녹는 중/사라짐) 및 사진 제보 | 필요 |
| 예측 | POST | `/api/preview` | 등록 전 융해·물때 예측 미리보기 | 필요 |
| 예측 | GET | `/api/countdown`, `/api/forecast/:id`, `/api/sky` | 카드 남은 시간 일괄 조회, 상세 예측, 실시간 날씨 배경 | 공개 |
| AI·지역 | POST / GET | `/api/analyze`, `/api/area` | Gemini 사진 특징 분석, 좌표→행정구역 조회 | 필요 |
| 공유 | POST | `/api/shares` | 꾸민 폴라로이드 스냅샷 저장 및 `/share/[code]` 발급 | 공개 |
| 사진 | GET | `/api/photo/posts/:id`, `history/:id`, `art/:id`, `pin/:id`, `share/:code` | 원본·이력·일러스트·지도 핀·공유 스냅샷 이미지 제공 | 공개 |
| 게시판 | GET / POST | `/api/board` | 공지·Q&A·컴플레인 목록/검색, 게시글 등록 | 조회 공개 / 등록 필요 |
| 게시판 | GET / PUT / DELETE | `/api/board/:id` | 게시글 상세, 수정·완료 토글·삭제(작성자) | 조회 공개 / 변경 작성자 |
| 게시판 | POST / DELETE | `/api/board/:id/reply`, `/api/board/:id/reply/:replyId` | 답변·댓글 등록 및 삭제(작성자) | 필요 |

---

## 검증

- `npm test` — 융해 예측, 물때 예측, 계절 전환, 일러스트, 추천 혼합, 캐릭터·코 조합, 날씨 배경, 방문 인증, 근처 쉴 곳 등 **34개 단위 테스트**
- `npm run lint` — ESLint 정적 검사
- `npm run build` — TypeScript 타입 검사 및 Next.js 프로덕션 빌드
- `npm run test:api` — 로컬 개발 서버 기준 API 권한 및 CRUD 스모크 테스트 ([scripts/smoke.mjs](scripts/smoke.mjs))

[초기 기획안과 화면 설계](https://github.com/madcamp-official/26w-w1-c1-03/blob/503d2f1b679893420994353fe96cfaec7bbcee47/README.md) · [몰입캠프 참가자 가이드](https://github.com/madcamp-official/participant-guide/wiki)
