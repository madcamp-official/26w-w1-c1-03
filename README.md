# ☃️ Snowlog & 🏖️ Sandlog

몰입캠프 26W 1주차 · 1분반 3팀 | KAIST 이승빈 · 성균관대학교 이예섬

겨울에는 길에서 만난 **눈사람(Snowlog)**, 여름에는 바닷가의 **모래성(Sandlog)**을 사진과 위치로 기록하고, 사라지기 전까지 남은 시간을 함께 지켜보는 계절 도감 지도입니다. 상단 로고를 누르면 눈 오는 마을과 여름 바다를 오갈 수 있습니다.

**[Snowlog 열기](https://snowlog.madcamp-kaist.org/)** · [주요 기능](#주요-기능) · [자동 배포](#자동-배포) · [로컬 실행](#로컬-실행) · [데이터베이스](#데이터베이스) · [API](#api-문서) · [모바일 화면](docs/mobile.png) · [설정 가이드](docs/setup.md)

![예시 데이터로 보는 Snowlog 피드](docs/home.png)

## 주요 기능

1. **두 계절 전환 (Snowlog ↔ Sandlog)** — 상단 로고를 클릭하면 겨울 눈사람 도감과 여름 모래성 도감이 전환 애니메이션과 함께 바뀝니다. 히어로 캐릭터 3인방을 눌러보면 말풍선·파티클·이스터에그로 반응합니다.
2. **폴라로이드 피드 & 인기 순위** — 얇은 마끈 줄과 나무 집게로 걸린 폴라로이드 갤러리로 게시물을 모아 봅니다.
   - **추천 피드**: GPS 또는 지도 기준점 기준 반경 10km 주변 글과 전국 인기 글을 번갈아 배치합니다.
   - **그림 ON/OFF 토글**: 피드와 인기 순위 모두에서 손그림 캐릭터 모드와 실제 사진 모드를 자유롭게 전환할 수 있습니다.
   - **인기 순위**: 좋아요(1점) + 방문 인증(3점) 기준으로 **현재 순위 · 역대 전체 · 연도별 순위**를 제공하며, 1위 대형 폴라로이드는 집게 두 개로 강조됩니다.
   - **추억관 & 비시즌 표시**: 사라진(녹거나 무너진) 게시물은 3일 후 기본 피드·순위에서 내려가 **추억관**으로 이동하며, 비시즌에는 자동으로 함께 노출됩니다.
3. **지도 둘러보기 & 근처 쉴 곳** — 멀리서는 숫자 클러스터로 모아 보고, 확대하면 캐릭터 프로필 핀이 나타납니다. 이미 사라진 게시물은 지도에서 제외되며, 확대 시 겨울에는 근처 붕어빵·카페, 여름에는 해변 근처 빙수·카페 핀이 함께 표시됩니다. 지역 검색 시 해당 위치로 부드럽게 이동합니다.
4. **기록하기 & 소멸·밀물 예측** — 직접 촬영하거나 사진을 올려 위치·공개 범위·현장 조건을 입력하면, 겨울에는 기상 기반 **녹는 시각**, 여름에는 물때·모래 물기 기반 **파도가 닿는 시각**을 미리 보고 상세 화면과 카드 시계 배지로 확인할 수 있습니다.
5. **방문 도장 인증** — 상세 화면에서 **GPS 인증**(정확한 위치 300m, 대략적 위치 1.5km 이내) 또는 **현장 사진 인증**(동의 후 Google Gemini로 동일 대상·신규 촬영 여부 비교)으로 방문 도장을 남깁니다. 마이페이지에서 등록·방문·좋아요 요약과 **방문 연도별 필터**를 제공합니다.
6. **폴라로이드 꾸미기 & 통합 공유 스튜디오** — 상세 화면의 **폴라로이드 공유**에서 배경·마스킹 테이프·손글씨 한 줄·펜 자유 그리기·겨울/여름 캐릭터 스티커 16종(녹음/사라짐 버전 포함, 이동·크기·회전·반전)으로 꾸밀 수 있습니다.
   - 꾸민 폴라로이드는 서버에 스냅샷으로 저장되어 전용 보기·저장 페이지(`/share/[code]`) 링크와 OG 미리보기 이미지를 생성합니다.
   - **카카오톡 직접 공유**, **인스타그램 스토리·DM 이미지 공유**(모바일 기본 브라우저는 OS 파일 공유 시트 직결, 카톡 인앱 브라우저는 외부 브라우저로 자동 전환), Facebook · WhatsApp · X · 밴드 · 이메일 · 링크 복사 · PNG 저장을 지원합니다.

[추천 피드](docs/near.png) · [겨울 지도](docs/winter.png) · [내 위치](docs/globe.png) · [확대 화면](docs/zoom.png)

### 사진 · 캐릭터 · 날씨 배경

- 직접 올린 사진은 그림 ON 모드에서 캐릭터 일러스트로, 그림 OFF 모드와 상세 화면·공유 카드에서는 실제 사진으로 표시됩니다.
- **겨울(Snowlog)**: 등록한 사진 속 모양(눈사람·동물·눈오리), 표정, 모자, 목도리, 옷, 소품에 맞춰 미리 그린 부품을 [조합](src/lib/snowmoji.mjs)해 피드·지도 캐릭터를 만듭니다. Gemini 키가 있으면 AI가 특징을 자동으로 읽고, 없거나 수정이 필요하면 직접 고를 수 있습니다. 특징이 없는 기존 사진은 Sharp + SVG 기반 자체 변환을 사용합니다.
- **여름(Sandlog)**: 모래성 표정(`face`)과 코 장식([noses.mjs](src/lib/noses.mjs) — 조약돌·조개·소라·불가사리·체리 등)을 조합해 피드와 지도 핀을 렌더링합니다.
- **실시간 날씨 배경**: 피드와 지도 캐릭터 배경은 해당 위치의 현재 날씨(맑음·흐림·비·눈·안개·천둥번개, 낮/밤)를 따릅니다. Open-Meteo에서 약 10km 단위로 조회해 15분간 캐시합니다.
- 변환본은 첫 조회 시 생성해 `.uploads/`에 저장하고 게시물 삭제·사진 교체 시 함께 정리합니다. `GET /api/photo/art/{id}`는 피드용 JPEG, `GET /api/photo/pin/{id}`는 지도용 PNG, `GET /api/photo/share/{code}`는 꾸민 폴라로이드 스냅샷 JPEG입니다.
- 대략적 위치를 선택하면 좌표를 소수점 둘째 자리까지 반올림하고 지역명은 앞 두 단어만 저장합니다.

### 녹는 시각(겨울)과 무너지는 시각(여름)은 어떻게 계산하나요?

#### ❄️ 겨울 눈사람 융해 예측 ([src/lib/melt.mjs](src/lib/melt.mjs))

최근 상태 기록 시각(없으면 촬영·제작 시각)부터 시간별로 눈이 줄거나 쌓인 양을 누적합니다.

| 입력 | 반영 방식 |
|---|---|
| 눈사람 | 크기(사람 크기 이상 옵션 포함), 단단함, 현재 상태로 초기 눈의 양을 추정합니다. |
| 현장 | 양지·반그늘·그늘, 바닥 재질, 주변 구조물, 눈 표면과 결빙 상태를 반영합니다. |
| 기상 | Open-Meteo 시간별 기온, 지면 온도, 직사광·산란광, 구름, 습도, 이슬점, 바람·돌풍, 비·소나기, 적설·신적설을 반영합니다. |

과거 최대 92일과 오늘 포함 16일 예보를 사용하며, 같은 격자 날씨는 15분간 재사용합니다. 예보 안에 녹지 않으면 기간 이후로 표시합니다. **예상 시각이 지나도 게시물 상태는 자동으로 바뀌지 않습니다.**

#### 🌊 여름 모래성 물때 예측 ([src/lib/tide.mjs](src/lib/tide.mjs))

찍을 때 모래성 주변 모래의 물기(`젖음` · `축축함` · `마름`)와 해변 위치의 물때 예보(국립해양조사원 KHOA API, 미설정/실패 시 연안 조석 모델 폴백) 및 강수 예보를 바탕으로 다음 밀물이 모래성에 닿는 예상 시간대를 계산합니다.

## 성능 및 크로스 플랫폼 최적화

- **로딩 최적화**: 지도(`Map`), 위치 선택(`FeedLocation`), 상세(`Detail`), 공유 스튜디오(`ShareStudio`) `React.lazy` 코드 스플리팅, `next/font/google`(`Gaegu`) 자체 호스팅, `/api/photo/*` 장기 `Cache-Control`, 초기 스켈레톤 및 샘플 사진 mozjpeg 경량화
- **렌더링·스크롤 60fps 최적화**: 카드 열기 시 불필요한 전체 피드 재조회 제거, 지역 검색 180ms 디바운스, `Hero` 분리 및 `PolaroidCard` 메모이제이션, 폴라로이드 집게 그림자 SVG 내장화, 모달 `backdrop-filter` 제거, `ShareStudio` 오프스크린 캔버스 캐싱 + `requestAnimationFrame` 전경 합성, 지도 눈송이 레이어 격리 및 상한 축소
- **OS별 사용감 보완**: PWA 매니페스트 및 아이콘, iOS 16px 입력 줌 방지, Windows 스크롤바 레이아웃 밀림 방지(`scrollbar-gutter: stable`), macOS/Android 모달 오버스크롤 차단(`overscroll-behavior: contain`), 터치 기기 hover 고착 방지(`@media (hover: hover)`)

## 자동 배포

[운영 서비스](https://snowlog.madcamp-kaist.org/)는 KCloud VM에서 실행하며 Cloudflare Tunnel을 통해 HTTPS로 공개합니다. 서비스 이용에 VPN은 필요하지 않습니다.

팀원은 개인 브랜치에서 개발하고 `main`을 대상으로 PR을 엽니다. 병합하면 서버가 약 1분 간격으로 새 커밋을 확인하고 `npm ci`, `npm test`, `npm run build`, `db:migrate`를 거쳐 자동 배포합니다. 실패 시 확인 방법은 [운영 가이드](docs/setup.md#자동-배포-확인)에 정리했습니다.

## 로컬 실행

처음 참여할 때는 아래 명령으로 저장소를 복제합니다. 이미 복제했다면 기존 프로젝트 폴더에서 시작하세요.

```sh
git clone https://github.com/madcamp-official/26w-w1-c1-03.git
cd 26w-w1-c1-03
```

각자 로컬 DB와 `.env`를 사용합니다. 로컬에서는 `BASE_URL=http://localhost:3000`을 유지하세요. 카카오와 Gemini 키 없이도 체험 계정으로 기본 기능을 확인할 수 있습니다.

Node.js 22+ (24에서 확인) 환경에서 저장소 루트 터미널 두 개를 사용합니다.

**첫 번째 터미널**에서 의존성을 설치하고 개발용 PostgreSQL 호환 DB인 PGlite를 실행합니다.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd run db:start
```

**두 번째 터미널**에서 스키마와 초기 실사 덤프 마이그레이션을 적용하고 앱을 실행합니다.

```powershell
npm.cmd run db:migrate
npm.cmd run dev
```

[localhost:3000](http://localhost:3000)에서 **로그인 → 체험 계정으로 시작**을 선택합니다. 개발 모드에서만 제공하며 로그인할 때마다 새 계정이 생깁니다. 별도 PostgreSQL을 쓰면 `DATABASE_URL`을 변경하고 `db:start`를 생략합니다.

### 기술과 설정

| 영역 | 현재 구현 |
|---|---|
| 화면과 API | Next.js 16 App Router, React 19, CSS, Node.js Route Handlers |
| 저장 | PostgreSQL, `pg`, 개발용 PGlite, 로컬 JPEG 파일(`.uploads/`) |
| 지도 | MapLibre GL JS + OpenFreeMap (WebGL 미지원 시 Leaflet 폴백) |
| 사진 · 공유 | `exifr` EXIF 시각 추출, `sharp` + SVG 캐릭터 변환, HTML5 Canvas 폴라로이드 스튜디오, Web Share API & Kakao Share SDK |
| 기상 · 조석 | Open-Meteo 시간별 기상 예보, 국립해양조사원(KHOA) 물때 예보 + 조석 모델 폴백 |
| 선택 연동 | 카카오 로그인·공유·행정구역 조회, Google Gemini 사진 특징 분석 및 현장 방문 사진 비교 |

[환경 변수 예시](.env.example)의 `BASE_URL`과 실제 접속 주소가 일치해야 저장 및 공유 링크가 정상 동작합니다. 카카오톡 공유 카드를 클릭해 서비스로 이동하려면 카카오 디벨로퍼스(`앱 > 제품 링크 관리 > 웹 도메인`)에 운영 도메인을 등록해야 합니다. 상세 설정은 [설정 가이드](docs/setup.md)를 참고하세요.

## 데이터베이스

[마이그레이션 010](db/migrations/010_shares.sql)까지 적용한 기준으로 서비스 테이블 12개, 조회용 뷰 1개, 적용 이력 테이블 1개입니다. **게시물의 현재 상태**, **방문 도장**, **기상 예측**, **공유 스냅샷**을 분리해 저장합니다.

### 테이블 관계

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
```

`weather_cache`는 여러 게시물이 공유하는 독립 테이블입니다. 게시물 좌표를 0.01도 단위로 반올림해 조회하며 게시물 ID로 연결하지 않습니다.

### 데이터가 저장되는 과정

| 동작 | 저장 위치와 규칙 |
|---|---|
| 로그인 | `users.kakao_id`는 고유합니다. `sessions`에 사용자별 UUID 토큰을 저장하며 기본 만료 기간은 7일입니다. |
| 게시물 등록 | `snowmen`에 계절(`season`: `winter`/`summer`), 작성자, 위치, 크기·환경(`site`)·모래성 정보(`shore`)를 저장합니다. |
| 사진 추가 | `photos.status_log_id`가 비어 있으면 대표 사진, 값이 있으면 해당 상태 기록 사진입니다. DB에는 경로와 캐릭터 특징(`traits`)을 저장하며 파일은 `.uploads/` 또는 `public/samples/`에 둡니다. |
| 사진 분석 | Gemini 분석 결과는 저장 시 `ai_analyses`에 기록하고, 사용자가 확정한 계산 입력값은 `snowmen`에 저장합니다. |
| 방문 인증 | `visits`에 사용자와 게시물당 도장 하나만 저장하며, 인증 좌표와 현장 비교 사진은 서버에 보관하지 않습니다. |
| 상태 기록 | `status_logs`에 변경 이력을 남기고 같은 트랜잭션에서 `snowmen.status`와 `gone_at`을 갱신합니다. |
| 반응 | `likes`는 복합 기본 키로 중복을 차단합니다. `comments.content`는 1~500자입니다. |
| 기상 · 예측 | `weather_cache`는 격자 좌표·시각 기준으로 15분간 캐시하며, 상세·카운트다운 조회 시 `survival_predictions`에 예측 이력을 남깁니다. |
| 공유 스냅샷 | 꾸민 폴라로이드를 공유하면 `shares`에 짧은 코드(`code`), 스냅샷 JPEG 경로(`image_url`), 메모(`memo`)를 저장해 `/share/[code]`로 제공합니다. |

**삭제 규칙** — 게시물을 삭제하면 연결된 사진, 상태 이력, 방문, 댓글, 좋아요, 분석, 예측, 공유 스냅샷이 함께 삭제됩니다. DB와 `.uploads/`를 함께 백업해야 합니다.

### 컬럼 사전

<details>
<summary>전체 테이블의 컬럼과 PostgreSQL 타입 보기</summary>

`?`는 NULL 허용을 뜻합니다. 기본 키 외의 참조 관계는 위 ERD를 참고하세요.

| 테이블 | 기본 키 | 나머지 컬럼 |
|---|---|---|
| `users` | `id bigint` | `kakao_id text`, `nickname text`, `profile_image_url text?`, `created_at timestamptz` |
| `sessions` | `token uuid` | `user_id bigint`, `expires timestamptz` |
| `snowmen` | `id bigint` | `user_id bigint`, `name text`, `description text`, `is_maker boolean`, `source text`, `instagram_url text?`, `latitude double precision`, `longitude double precision`, `location_source text`, `location_visibility text`, `address text?`, `sido text?`, `sigungu text?`, `height_cm integer?`, `snow_hardness text?`, `status text`, `made_at timestamptz`, `gone_at timestamptz?`, `created_at timestamptz`, `updated_at timestamptz`, `sun real`, `shape text`, `diameter_cm integer?`, `site jsonb`, `season text`, `shore jsonb` |
| `photos` | `id bigint` | `snowman_id bigint`, `status_log_id bigint?`, `image_url text`, `traits jsonb?`, `created_at timestamptz` |
| `visits` | `snowman_id, user_id` | `created_at timestamptz` |
| `status_logs` | `id bigint` | `snowman_id bigint`, `user_id bigint?`, `status text`, `note text`, `observed_at timestamptz` |
| `likes` | `snowman_id, user_id` | `created_at timestamptz` |
| `comments` | `id bigint` | `snowman_id bigint`, `user_id bigint`, `content text`, `created_at timestamptz` |
| `ai_analyses` | `id bigint` | `snowman_id bigint`, `photo_id bigint?`, `height_cm integer?`, `shape text?`, `surroundings text?`, `sun_exposure text?`, `detected_status text?`, `raw_response jsonb?`, `created_at timestamptz` |
| `survival_predictions` | `id bigint` | `snowman_id bigint`, `predicted_gone_at timestamptz?`, `model_version text`, `created_at timestamptz`, `weather_at timestamptz?` |
| `weather_cache` | `grid_lat, grid_lng, forecast_at` | `temperature_c real`, `solar_radiation real?`, `wind_speed_ms real?`, `humidity_pct real?`, `precipitation_mm real?`, `fetched_at timestamptz`, `rain_mm real?`, `snowfall_cm real?`, `conditions jsonb?` |
| `shares` | `code text` | `snowman_id bigint`, `image_url text`, `memo text`, `created_at timestamptz` |
| `schema_migrations` | `name text` | `applied_at timestamptz` |

</details>

### 스키마 변경 이력

| 파일 | 변경 내용 |
|---|---|
| [001_init.sql](db/migrations/001_init.sql) | 사용자, 게시물, 사진, 상태 기록, 댓글, 좋아요, 분석, 예측, 기상 캐시 생성 |
| [002_app.sql](db/migrations/002_app.sql) | 세션, 햇빛 계수와 형태, `feed` 뷰 추가 |
| [003_melt.sql](db/migrations/003_melt.sql) | 몸통 지름, 강우량·신적설량, 기상 조회 시각과 예측 인덱스 추가 |
| [004_site.sql](db/migrations/004_site.sql) | 현장 조건(`site`)과 시간대별 기상 상세(`conditions`) JSONB 추가 |
| [006_traits.sql](db/migrations/006_traits.sql) | 대표 사진의 캐릭터 특징(`traits` JSONB) 추가 |
| [007_visits.sql](db/migrations/007_visits.sql) | 방문 도장(`visits`) 및 조회 인덱스 추가 |
| [008_season.sql](db/migrations/008_season.sql) | 겨울/여름 계절(`season`) 및 모래성 정보(`shore` JSONB) 추가 |
| [009_photo_dumps.sql](db/migrations/009_photo_dumps.sql) | 사진 없는 가짜 예시 정리 및 겨울·여름 실사 덤프 게시물 12건 추가 |
| [010_shares.sql](db/migrations/010_shares.sql) | 꾸민 폴라로이드 전용 공유 스냅샷(`shares`) 테이블 추가 |

[마이그레이션 실행기](scripts/db-migrate.mjs)는 `schema_migrations`에서 적용한 파일명을 확인한 뒤 새 파일만 이름순으로 트랜잭션 실행합니다. 다음 스키마 변경은 `011_*.sql`로 추가하세요.

## API 문서

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/api/me` | 로그인 상태, 설정, 계절 연도·내 기록 요약 | `season`, 세션 쿠키 | 닉네임, 기능 플래그, `years`, `myStats` | 선택 |
| GET | `/api/auth/kakao`, `/api/auth/kakao/callback` | 카카오 로그인 | OAuth | 리다이렉트 | 공개 |
| POST | `/api/demo`, `/api/logout` | 개발용 로그인, 로그아웃 | 쿠키 | 세션 변경 | 로그아웃만 |
| GET | `/api/posts` | 피드, 지도 범위, 인기 순위, 추억관 | `season`, `bounds`, `sort`, `period`, `lat`, `lng`, `area`, `filter`, `seed`, `offset` | 게시물 목록 | 선택 |
| POST | `/api/posts` | 게시물 등록 | 이름, 사진/URL, 위치, 시각, 계절, 특징 | `id` | 필요 |
| GET | `/api/posts/:id` | 게시물 상세 | `id` | 게시물, 댓글, 이력 | 공개 |
| PUT, DELETE | `/api/posts/:id` | 게시물 수정·삭제 | 게시물 데이터 | `id` | 작성자 |
| POST | `/api/posts/:id/like`, `/api/posts/:id/comment` | 좋아요, 댓글 | `liked` 또는 `body` | 성공 여부 | 필요 |
| POST | `/api/posts/:id/visit` | 방문 도장 인증·취소 | `method`(`gps`/`photo`), 좌표 또는 현장 사진 | 방문 상태 | 필요 |
| POST | `/api/posts/:id/history` | 상태 변화 기록 | `status`, `photo`, `estimate` | `id` | 작성자 |
| POST | `/api/shares` | 꾸민 폴라로이드 공유 스냅샷 저장 | `postId`, `image`, `memo` | `code`, `url`, `imageUrl` | 공개 |
| GET | `/api/photo/posts/:id`, `/api/photo/history/:id` | 원본·이력 사진 | 게시물 또는 이력 `id` | JPEG | 공개 |
| GET | `/api/photo/art/:id`, `/api/photo/pin/:id` | 피드 일러스트, 지도 프로필 | 게시물 `id` | JPEG, PNG | 공개 |
| GET | `/api/photo/share/:code` | 꾸민 폴라로이드 공유 이미지 (`?download=1` 다운로드) | 공유 `code` | JPEG | 공개 |
| POST | `/api/preview` | 등록 전 융해·물때 예측 | 계절, 위치·크기·환경·시간 | 시간별 예보 기반 추정 | 로그인 |
| GET | `/api/countdown` | 피드 카드 남은 시간 일괄 조회 | `ids`(최대 48개) | 게시물별 남은 시간·상태 | 공개 |
| GET | `/api/sky` | 배경 날씨 일괄 조회 | `ids`(최대 100개) | 게시물별 날씨 코드 | 공개 |
| GET | `/api/forecast/:id` | 상세 융해·물때 예측 | `id` | 상태, 예상 시각, 기상/물때 요약 | 공개 |
| POST | `/api/analyze` | Gemini 사진 특징 분석 | `photo`, `season` | 특징·크기·모래 물기 | 필요 |
| GET | `/api/area` | 좌표 → 행정구역 조회 | `lat`, `lng` | 지역명 | 필요 |

요청 예시는 [통합 테스트](scripts/smoke.mjs)에서 확인할 수 있습니다.

## 검증

- `npm test` — 융해 예측, 물때 예측, 계절 전환, 일러스트 처리, 추천 피드 혼합, 캐릭터·코 조합, 날씨 배경, 방문 인증, 근처 쉴 곳 등 34개 단위 테스트를 실행합니다.
- `npm run test:api` — 로컬 개발 서버에서 체험 계정 두 개로 권한과 게시물 등록·수정·삭제를 확인합니다.
- `npm run lint`와 `npm run build` — ESLint 정적 검사와 TypeScript·프로덕션 빌드를 실행합니다.

[초기 기획안과 화면 설계](https://github.com/madcamp-official/26w-w1-c1-03/blob/503d2f1b679893420994353fe96cfaec7bbcee47/README.md) · [몰입캠프 참가자 가이드](https://github.com/madcamp-official/participant-guide/wiki)
