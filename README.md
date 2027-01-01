# ☃️ Snowlog

몰입캠프 26W 1주차 · 1분반 3팀 | KAIST 이승빈 · 성균관대학교 이예섬

눈사람을 만들거나 길에서 만났을 때 사진과 위치를 남기는 겨울 지도입니다. 근처에 아직 남아 있는 눈사람을 발견하고, 같은 자리에서 다시 찍은 사진으로 녹아 가는 과정을 기록할 수 있습니다.

**[Snowlog 열기](https://snowlog.madcamp-kaist.org/)** · [자동 배포](#자동-배포) · [로컬 실행](#로컬-실행) · [데이터베이스](#데이터베이스) · [API](#api-문서) · [모바일 화면](docs/mobile.png) · [설정 가이드](docs/setup.md)

![예시 데이터로 보는 Snowlog 피드](docs/home.png)

## 사용 흐름

1. **발견하기** — GPS 또는 지도에서 기준점을 고르면 반경 10km의 가까운 글과 전국 인기 글이 번갈아 나옵니다. 위치를 정하지 않으면 최신 글과 인기 글이 섞입니다.
2. **지도 둘러보기** — 위치 권한을 허용하면 내 위치 주변으로 확대되고 스노글로브가 표시됩니다. 멀리서는 숫자로 모아 보고, 확대하면 눈사람별 프로필을 볼 수 있습니다.
3. **기록하기** — 직접 촬영하거나 사진을 선택하고, 위치와 공개 범위를 정합니다. 촬영 시각과 크기, 햇빛 조건을 확인한 뒤 예상 소멸 시각을 미리 볼 수 있습니다.
4. **방문 도장** — 상세 화면에서 GPS로 인증합니다. 정확한 위치는 300m, 대략적인 위치는 1.5km 이내여야 합니다. 원본 사진과 Gemini 키가 있으면 동의 후 등록 사진과 현장 사진을 Google Gemini로 비교할 수도 있습니다. 같은 눈사람을 새로 찍은 사진으로 판단될 때만 인정합니다. 브라우저 위치와 AI 비교는 실제 방문을 보장하지 않습니다.
5. **다시 방문하기** — 작성자는 상태와 사진을 추가하거나 글을 수정·삭제할 수 있습니다. 사라진 눈사람은 **눈사람 추억관**에서 다시 볼 수 있습니다. 추억관을 누를 때마다 무작위로 섞이며 더보기에서는 같은 순서가 이어집니다.
6. **공유하기** — 댓글과 좋아요를 남기고 공유 이미지를 만들 수 있습니다. 마이페이지에서는 내 글과 좋아요한 글을 모아 봅니다.

[추천 피드](docs/near.png) · [겨울 지도](docs/winter.png) · [내 위치](docs/globe.png) · [확대 화면](docs/zoom.png)

### 사진과 위치

- 직접 올린 사진은 피드에서 눈사람 일러스트로 표시됩니다. 지도에서는 숫자를 누르면 확대되고, 가까이에서는 원형 프로필이 보입니다. 겹치는 프로필을 누르면 목록에서 선택할 수 있습니다. 상세 화면과 공유 이미지에는 실제 사진을 사용합니다.
- 서버는 사진 중앙의 밝은 부분과 색상으로 눈사람의 비율과 모자·목도리 색을 추정합니다. 사진 배경은 색 단계를 줄여 겨울색으로 표현합니다. 직접 그린 SVG 캐릭터를 사용하며 이 기능에 외부 AI 호출이나 API 키가 필요하지 않습니다. 가운데에 눈사람 한 개가 크게 보이는 사진에서 가장 잘 동작합니다. 여러 눈사람이나 복잡한 배경은 다르게 표현될 수 있습니다.
- 등록할 사진 속 모양(눈사람·동물·눈오리), 표정, 모자, 목도리, 옷, 든 물건에 맞춰 미리 그린 부품을 [조합](src/lib/snowmoji.mjs)한 캐릭터가 피드와 지도에 나옵니다. Gemini 키가 있으면 사진을 골랐을 때 AI가 특징을 읽어 캐릭터를 만듭니다. 사진에 눈사람이 여럿이면 가운데 한 명과 옆의 작은 눈사람으로 표현합니다. 결과를 고치거나, 키가 없거나 읽지 못했을 때는 그림을 보고 직접 고릅니다. 특징을 저장하지 않은 기존 게시물은 위의 일러스트를 그대로 사용합니다.
- 피드의 캐릭터와 지도의 캐릭터 아이콘 배경은 눈사람이 있는 곳의 지금 날씨(맑음·흐림·비·눈·안개·천둥번개, 낮과 밤)를 따릅니다. 날씨는 Open-Meteo에서 약 10km 단위로 조회하고 15분 동안 다시 사용합니다. 날씨를 모르거나 사라진 눈사람이면 기본 배경을 씁니다.
- 본인이 촬영했거나 공유 및 변형 권한이 있는 사진을 사용하세요. 일러스트는 익명화 수단이 아니며 실제 사진이 공개됩니다. Instagram 링크는 원본 사진을 내려받아 변환하지 않습니다.
- 변환본은 첫 조회 시 생성해 .uploads에 저장하고 게시물을 삭제하거나 대표 사진을 교체하면 함께 정리합니다. GET /api/photo/art/{id}는 피드용 JPEG, GET /api/photo/pin/{id}는 지도용 PNG입니다.
- 인스타그램은 공개 게시물 및 릴스 링크를 삽입합니다. 게시물의 외부 삽입 설정에 따라 표시되지 않을 수 있습니다.
- 추천 기준점과 게시물 위치는 별도로 선택합니다. 대략적 위치를 선택하면 좌표를 소수점 둘째 자리까지 반올림하고 지역명은 첫 두 단어만 저장합니다.

### 녹는 시각은 어떻게 계산하나요?

[예측 코드](src/lib/melt.mjs)는 최근 상태 기록 시각부터 시간별로 눈이 줄거나 쌓인 양을 누적합니다. 기록이 없으면 촬영·제작 시각부터 계산합니다.

| 입력 | 반영 방식 |
|---|---|
| 눈사람 | 높이, 몸통 지름, 형태, 단단함과 현재 상태로 초기 눈의 양을 추정합니다. 지름을 생략하면 높이와 형태로 계산합니다. |
| 현장 | 양지·반그늘·그늘, 바닥 재질, 벽이나 지붕, 눈 표면과 결빙 상태를 반영합니다. |
| 기상 | 기온, 지면 온도, 직사광과 산란광, 구름, 습도, 이슬점, 바람과 돌풍, 비·소나기, 기존 적설과 새 눈을 반영합니다. |

촬영·등록·현재 시점의 일사량과 일조 시간은 해당 위치의 Open-Meteo 시간대별 자료입니다. 사진에서 촬영 시각을 읽을 수 있으며 실제 현장의 그림자나 눈 상태는 직접 보정합니다.

상세 화면을 보는 동안 매분, 화면으로 돌아올 때 다시 계산합니다. 같은 격자의 날씨는 15분간 재사용하며, 조회 실패 시 최대 3시간 전 자료를 사용하고 화면에 알립니다. 과거 최대 92일과 오늘 포함 16일 예보를 사용합니다. 예보 안에 녹지 않으면 기간 이후로 표시합니다. **예상 시각이 지나도 게시물 상태는 자동으로 바뀌지 않습니다.**

## 자동 배포

[운영 서비스](https://snowlog.madcamp-kaist.org/)는 KCloud VM에서 실행하며 Cloudflare Tunnel을 통해 HTTPS로 공개합니다. 서비스 이용에 VPN은 필요하지 않습니다.

팀원은 개인 브랜치에서 개발하고 `main`을 대상으로 PR을 엽니다. 병합하면 서버가 약 1분 간격으로 새 커밋을 확인하고 테스트와 빌드를 진행합니다. 빌드와 배포에는 추가 시간이 걸립니다. 실패 시 확인 방법은 [운영 가이드](docs/setup.md#자동-배포-확인)에 정리했습니다.

## 로컬 실행

처음 참여할 때는 아래 명령으로 저장소를 복제합니다. 이미 복제했다면 기존 프로젝트 폴더에서 시작하세요.

```sh
git clone https://github.com/madcamp-official/26w-w1-c1-03.git
cd 26w-w1-c1-03
```

각자 로컬 DB와 `.env`를 사용합니다. 로컬에서는 `BASE_URL=http://localhost:3000`을 유지하세요. 카카오와 Gemini 키 없이도 체험 계정으로 기본 기능을 확인할 수 있습니다.


Node.js 24에서 확인했습니다. 저장소 루트에서 터미널 두 개를 사용합니다. 기존 `.env`가 있으면 그대로 사용하세요.

**첫 번째 터미널**에서 의존성을 설치하고 개발용 PostgreSQL 호환 DB인 PGlite를 실행합니다.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd run db:start
```

**두 번째 터미널**에서 스키마를 적용하고 앱을 실행합니다.

```powershell
npm.cmd run db:migrate
# 처음에 예시 게시물이 필요할 때만 실행
npm.cmd run db:seed
npm.cmd run dev
```

[localhost:3000](http://localhost:3000)에서 **로그인 → 체험 계정으로 시작**을 선택합니다. 개발 모드에서만 제공하며 로그인할 때마다 새 계정이 생깁니다. 예시 데이터 명령은 `sample-` 계정의 데이터를 교체하므로 개발 DB에서만 사용하세요.

기존 설치를 업데이트할 때는 앱과 개발 DB를 종료한 후 위 순서에서 `db:seed`를 건너뜁니다. 별도 PostgreSQL을 쓰면 `DATABASE_URL`을 변경하고 `db:start`도 생략합니다.

### 기술과 설정

| 영역 | 현재 구현 |
|---|---|
| 화면과 API | Next.js App Router, React, CSS, Node.js Route Handlers |
| 저장 | PostgreSQL, pg, 개발용 PGlite, 로컬 JPEG 파일 |
| 지도 | MapLibre GL JS와 OpenFreeMap, WebGL 미지원 시 Leaflet |
| 사진 | exifr로 촬영 시각 읽기, Sharp와 SVG로 일러스트 변환, Canvas 공유 카드 |
| 선택 연동 | 카카오 로그인·행정구역 조회, Gemini 사진 분석(사진 선택란에 전송 안내 표시) |

[환경 변수 예시](.env.example)의 `BASE_URL`과 실제 접속 주소가 일치해야 저장할 수 있습니다. 지도 표시와 일러스트 변환에는 카카오·Gemini 키가 필요하지 않습니다. 지도 타일과 날씨 조회에는 인터넷이 필요합니다. 연동 키와 콜백 주소는 [설정 가이드](docs/setup.md)를 참고하세요.

## 데이터베이스

[마이그레이션 007](db/migrations/007_visits.sql)까지 적용한 기준으로 서비스 테이블 11개, 조회용 뷰 1개, 적용 이력 테이블 1개입니다. **게시물의 현재 상태**, **방문 시 확인한 기록**, **기상 예측**을 따로 저장합니다.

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
```

`weather_cache`는 여러 게시물이 공유하는 독립 테이블입니다. 게시물 좌표를 0.01도 단위로 반올림해 조회하며 게시물 ID로 연결하지 않습니다.

### 데이터가 저장되는 과정

| 동작 | 저장 위치와 규칙 |
|---|---|
| 로그인 | `users.kakao_id`는 고유합니다. `sessions`에 사용자별 UUID 토큰을 저장하며 기본 만료 기간은 7일입니다. |
| 게시물 등록 | `snowmen`에 작성자, 사진 출처, 위치, 크기와 환경을 저장합니다. `made_at`은 촬영·제작 시각, `created_at`은 등록 시각입니다. |
| 사진 추가 | `photos.status_log_id`가 비어 있으면 대표 사진, 값이 있으면 해당 상태 기록의 사진입니다. DB에는 경로만 저장하며 JPEG와 변환본은 `.uploads/`에 둡니다. |
| 사진 분석 | 선택한 Gemini 분석 결과는 사진과 함께 저장할 때 `ai_analyses`에 기록합니다. 사용자가 수정한 실제 계산 입력값은 `snowmen`에 남습니다. |
| 방문 인증 | 사용자와 눈사람마다 도장 하나만 저장하며 취소 시 삭제합니다. 인증 좌표와 인증 사진은 Snowlog에 저장하지 않습니다. 상태 제보로 도장이 생기지 않습니다. |
| 상태 기록 | 작성자와 제보자의 변경을 `status_logs`에 추가하고 같은 트랜잭션에서 `snowmen.status`를 변경합니다. 상태는 `alive`, `melting`, `gone`이며 사라짐 확인 시각은 `gone_at`입니다. `note`에는 직전 예상 문구를 남깁니다. |
| 반응 | `likes`는 게시물과 사용자의 복합 기본 키로 중복을 차단합니다. `comments.content`는 1~500자입니다. |
| 기상 조회 | `weather_cache`는 격자 위도·경도와 예보 대상 시각을 복합 기본 키로 사용합니다. 같은 키의 자료는 갱신하고 조회 시각을 `fetched_at`에 남깁니다. |
| 예측 조회 | 등록 전 미리보기는 예측 이력을 만들지 않습니다. 상세 조회 시 유효한 최신 자료로 계산한 결과를 `survival_predictions`에 기록합니다. 같은 게시물·기상 조회 시각·예상 시각의 중복 저장을 피합니다. |

**예측과 실제 기록 비교** — `survival_predictions.weather_at`은 기상 자료를 가져온 시각이고, `predicted_gone_at`은 예상 소멸 시각입니다. 현재 모델 `v2`에서 예상 시각이 비어 있으면 예보 범위를 넘긴 경우입니다. 실제 확인 시각은 `snowmen.gone_at`으로 별도 관리합니다.

**삭제 규칙** — 게시물을 삭제하면 해당 사진 행, 상태 이력, 댓글, 좋아요, 분석 및 예측 결과도 삭제됩니다. 사용자 삭제 시 남아 있는 상태 기록의 작성자 참조와 사진 삭제 시 남아 있는 분석의 사진 참조는 각각 `NULL`이 됩니다. 파일 정리는 앱에서 처리하므로 DB와 `.uploads/`를 함께 백업해야 합니다.

### 컬럼 사전

<details>
<summary>전체 테이블의 컬럼과 PostgreSQL 타입 보기</summary>

`?`는 NULL 허용을 뜻합니다. 기본 키 외의 참조 관계는 위 ERD를 참고하세요.

| 테이블 | 기본 키 | 나머지 컬럼 |
|---|---|---|
| `users` | `id bigint` | `kakao_id text`, `nickname text`, `profile_image_url text?`, `created_at timestamptz` |
| `sessions` | `token uuid` | `user_id bigint`, `expires timestamptz` |
| `snowmen` | `id bigint` | `user_id bigint`, `name text`, `description text`, `is_maker boolean`, `source text`, `instagram_url text?`, `latitude double precision`, `longitude double precision`, `location_source text`, `location_visibility text`, `address text?`, `sido text?`, `sigungu text?`, `height_cm integer?`, `snow_hardness text?`, `status text`, `made_at timestamptz`, `gone_at timestamptz?`, `created_at timestamptz`, `updated_at timestamptz`, `sun real`, `shape text`, `diameter_cm integer?`, `site jsonb` |
| `photos` | `id bigint` | `snowman_id bigint`, `status_log_id bigint?`, `image_url text`, `created_at timestamptz` |
| `visits` | `snowman_id, user_id` | `created_at timestamptz` |
| `status_logs` | `id bigint` | `snowman_id bigint`, `user_id bigint?`, `status text`, `note text`, `observed_at timestamptz` |
| `likes` | `snowman_id bigint`<br>`user_id bigint` | `created_at timestamptz` |
| `comments` | `id bigint` | `snowman_id bigint`, `user_id bigint`, `content text`, `created_at timestamptz` |
| `ai_analyses` | `id bigint` | `snowman_id bigint`, `photo_id bigint?`, `height_cm integer?`, `shape text?`, `surroundings text?`, `sun_exposure text?`, `detected_status text?`, `raw_response jsonb?`, `created_at timestamptz` |
| `survival_predictions` | `id bigint` | `snowman_id bigint`, `predicted_gone_at timestamptz?`, `model_version text`, `created_at timestamptz`, `weather_at timestamptz?` |
| `weather_cache` | `grid_lat numeric`<br>`grid_lng numeric`<br>`forecast_at timestamptz` | `temperature_c real`, `solar_radiation real?`, `wind_speed_ms real?`, `humidity_pct real?`, `precipitation_mm real?`, `fetched_at timestamptz`, `rain_mm real?`, `snowfall_cm real?`, `conditions jsonb?` |
| `schema_migrations` | `name text` | `applied_at timestamptz` |

</details>

다음 두 JSONB 컬럼은 [예측 코드](src/lib/melt.mjs)에서 다음과 같이 사용합니다.

- `snowmen.site`는 바닥(`ground`), 주변 구조물(`exposure`), 눈 표면(`surface`), 결빙 상태(`base`)를 담습니다. 기본값은 빈 객체이며 입력이 없으면 눈밭·트인 곳·보통 표면·보통 결빙 상태로 계산합니다.
- `weather_cache.conditions`는 시간대별 계산 입력입니다. 직사광과 산란광은 W/m², 풍속과 돌풍은 m/s, 일조 시간은 초, 기존 적설은 m, 새 눈은 cm, 비와 소나기의 합은 mm 단위입니다.

### 피드 조회와 인덱스

`feed`는 [002_app.sql](db/migrations/002_app.sql)에 정의된 일반 뷰입니다. 사용자와 게시물을 연결하고 대표 사진 유무, 댓글·좋아요 수, 최근 관찰 시각을 조회합니다. [API](src/lib/api.js)에서 지름, 현장 조건, 내 글 여부와 좋아요 여부를 추가합니다.

- 게시물은 좌표, 등록 시각, 시도·시군구, 작성자별 인덱스를 둡니다. 추천 조회는 SQL에서 거리와 전국 인기 순위를 구한 뒤 중복을 제거해 섞습니다. 랭킹과 전국 인기순은 좋아요 1개당 1점, 방문 인증 1명당 3점을 합산합니다. 동점이면 방문자가 많은 글, 그다음엔 최근 등록한 글이 먼저 나옵니다.
- 상태 기록과 예측은 게시물별 시각 순으로 조회할 수 있습니다. 예측에는 게시물과 기상 조회 시각을 묶은 인덱스도 있습니다.

최근 게시물의 현재 상태와 마지막 예측을 확인하는 읽기 전용 예시입니다.

```sql
SELECT s.id, s.name, s.status, s.gone_at,
       p.weather_at, p.predicted_gone_at, p.model_version
FROM snowmen AS s
LEFT JOIN LATERAL (
    SELECT weather_at, predicted_gone_at, model_version
    FROM survival_predictions
    WHERE snowman_id = s.id
    ORDER BY created_at DESC, id DESC
    LIMIT 1
) AS p ON true
ORDER BY s.created_at DESC
LIMIT 10;
```

### 스키마 변경 이력

| 파일 | 변경 내용 |
|---|---|
| [001_init.sql](db/migrations/001_init.sql) | 사용자, 게시물, 사진, 상태 기록, 댓글, 좋아요, 분석, 예측, 기상 캐시 생성 |
| [002_app.sql](db/migrations/002_app.sql) | 세션, 햇빛 계수와 형태, 피드 뷰 추가 |
| [003_melt.sql](db/migrations/003_melt.sql) | 몸통 지름, 강우량과 신적설량, 기상 조회 시각과 예측 인덱스 추가 |
| [004_site.sql](db/migrations/004_site.sql) | 현장 조건과 시간대별 기상 상세값을 JSONB로 추가 |
| [006_traits.sql](db/migrations/006_traits.sql) | 사진 특징 저장 |
| [007_visits.sql](db/migrations/007_visits.sql) | 방문 도장 및 조회 인덱스 |
| [006_traits.sql](db/migrations/006_traits.sql) | 대표 사진의 눈사람 캐릭터 특징을 JSONB로 추가 |

[마이그레이션 실행기](scripts/db-migrate.mjs)는 `schema_migrations`에서 적용한 파일명을 확인한 뒤 새 파일만 이름순으로 실행합니다. 각 파일은 별도 트랜잭션으로 처리됩니다. 이미 적용한 SQL은 유지하고 다음 변경은 `005_*.sql`로 추가하세요.

## API 문서

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | /api/me | 로그인 상태와 기능 설정 | 세션 쿠키 | 닉네임, 기능 플래그 | 선택 |
| GET | /api/auth/kakao, /api/auth/kakao/callback | 카카오 로그인 | OAuth | 리다이렉트 | 공개 |
| POST | /api/demo, /api/logout | 개발용 로그인, 로그아웃 | 쿠키 | 세션 변경 | 로그아웃만 |
| GET | /api/posts | 피드, 범위, 순위 | bounds=남,북,서,동 / sort=mix 또는 popular / lat, lng / area / filter / offset | 목록 | 선택 |
| POST | /api/posts | 등록 | 이름, 사진 또는 URL, 위치, 시각, 특징 | id | 필요 |
| GET | /api/posts/:id | 게시물 상세 | id | 게시물, 댓글, 이력 | 공개 |
| PUT, DELETE | /api/posts/:id | 수정·삭제 | 게시물 또는 빈 객체 | id | 작성자 |
| POST | /api/posts/:id/like, /api/posts/:id/comment | 좋아요, 댓글 | liked 또는 body | 성공 여부 | 필요 |
| POST | /api/posts/:id/history | 변화 기록 | status, photo, estimate | id | 작성자 |
| GET | /api/photo/posts/:id, /api/photo/history/:id | 사진 | 게시물 또는 이력 id | JPEG | 공개 |
| GET | /api/photo/art/:id, /api/photo/pin/:id | 피드 일러스트, 지도 프로필 | 게시물 id | JPEG, PNG | 공개 |
| POST | /api/preview | 등록 전 융해 예측 | 위치·크기·환경·시간 | 시간별 예보 기반 추정 | 로그인 |
| GET | /api/sky | 배경 날씨 | ids(쉼표로 구분, 최대 100개) | 게시물별 날씨 이름 또는 null | 공개 |
| GET | /api/forecast/:id | 융해 추정 | id | 상태, 예상 시각, 기상 요약 | 공개 |
| POST | /api/analyze | 사진 분석 | photo | 특징 | 필요 |
| GET | /api/area | 행정구역 조회 | lat, lng | 지역명 | 필요 |

요청 예시는 [통합 테스트](scripts/smoke.mjs)에서 확인할 수 있습니다.

## 궁금한 것

- 눈사람의 크기와 기상 조건을 반영한 소멸 예측의 정확도를 어떻게 검증할 수 있을까?
- 다양한 사진을 일관된 그림체로 변환하면서 원본의 특징을 유지할 수 있을까?
- 게시물이 많아졌을 때 지도와 피드의 DB 조회 속도를 어떻게 개선할 수 있을까?
- 기상 데이터와 소멸 예측 이력이 계속 쌓이면 어떤 기준으로 관리해야 할까?

## 검증

- `npm test` — 융해 계산, 일러스트 처리, 추천 피드 순서, 캐릭터 부품, 날씨 배경을 검사합니다.
- `npm run test:api` — 로컬 개발 서버에서 체험 계정 두 개로 권한과 게시물 등록·수정·삭제를 확인합니다. 테스트 글은 삭제하고 계정은 남습니다.
- `npm run lint`와 `npm run build` — 정적 검사와 프로덕션 빌드를 실행합니다.

[초기 기획안과 화면 설계](https://github.com/madcamp-official/26w-w1-c1-03/blob/503d2f1b679893420994353fe96cfaec7bbcee47/README.md) · [몰입캠프 참가자 가이드](https://github.com/madcamp-official/participant-guide/wiki)
