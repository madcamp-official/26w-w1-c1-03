# ☃️ Snowlog & 🏖️ Sandlog

> **녹기 전에, 파도 오기 전에 — 우리 동네 눈사람과 바닷가 모래성을 기록하는 계절 도감 지도**
>
> 몰입캠프 26W 1주차 · 1분반 3팀 | KAIST 이승빈 · 성균관대학교 이예섬

**[서비스 열기](https://snowlog.madcamp-kaist.org/)** · [화면 둘러보기](#화면-둘러보기) · [핵심 기능](#핵심-기능) · [전체 파이프라인](#전체-파이프라인) · [예측 모델](#소멸--밀물-예측) · [아키텍처](#아키텍처--기술-스택) · [보안 및 최적화](#보안-및-성능-최적화) · [로컬 실행](#로컬-실행) · [데이터베이스](#데이터베이스) · [API 명세](#api-명세) · [백엔드 문서](docs/backend.md) · [설정 가이드](docs/setup.md)

![Snowlog 메인 피드](docs/home.png)

---

## 프로젝트 소개

**Snowlog & Sandlog**는 금방 녹거나 파도에 쓸려 사라지는 계절의 순간을 사진·위치·시간과 함께 기록하고 공유하는 위치 기반 도감 웹 서비스입니다.

- **❄️ 겨울 (Snowlog)**: 길에서 만난 눈사람을 찍어 올리면 동네 시간별 기상 예보와 현장 조건을 반영해 **예상 녹는 시각**을 계산합니다.
- **🏖️ 여름 (Sandlog)**: 상단 로고를 누르면 여름 바다 모드로 전환되어 바닷가 모래성을 기록하고, 모래 물기와 해변 물때를 바탕으로 **파도가 닿는 시각**을 예측합니다.
- **🚀 누구나 바로 시작**: **게스트 로그인**(7일 유지)으로 즉시 체험한 뒤 **일반 회원가입(아이디/비밀번호)**이나 **카카오 로그인**으로 전환하면 게스트 시절의 게시물·방문 도장·좋아요·댓글 기록이 그대로 병합됩니다.

---

## 화면 둘러보기

| ❄️ 겨울 Snowlog | 🏖️ 여름 Sandlog |
| :---: | :---: |
| ![Snowlog 피드](docs/home.png) | ![Sandlog 피드](docs/sandlog.png) |
| **눈사람 폴라로이드 피드 · 캐릭터/실제 사진 토글 · 히어로 인터랙션** | **상단 로고로 전환되는 모래성 바다 도감 · 동적 파비콘** |

| 🗺️ 계절 지도 & 상태 필터 | 🎨 폴라로이드 꾸미기 & 공유 스튜디오 |
| :---: | :---: |
| ![눈사람 마을 지도](docs/map.png) | ![폴라로이드 꾸미기 스튜디오](docs/share.png) |
| **상태 필터 · 하단 목록 드로어 · 장소 검색 · 근처 쉴 곳 핀** | **해당 사진 프로필 캐릭터 스티커 · 테이프·펜·손글씨 · 카톡/인스타 공유** |

| 📋 소통 게시판 (공지 · Q&A · 컴플레인) | 📱 모바일 반응형 하단 탭 바 |
| :---: | :---: |
| ![소통 게시판](docs/board.png) | <img src="docs/mobile.png" alt="모바일 화면" width="260" /> |
| **공지 상단 고정 · 분류 필터 · 검색 · 답변 · 해결 완료 표시** | **PC는 상단 메뉴 · 모바일 터치 기기는 하단 고정 탭 바 · 뒤로가기 연동** |

---

## 핵심 기능

### 1. 계절 전환 & 인터랙티브 히어로
- 상단 로고 클릭 시 겨울(`Snowlog`)과 여름(`Sandlog`)의 테마·일러스트·데이터·지도·브라우저 탭 제목과 **파비콘(눈사람 ↔ 모래성)**이 전환 애니메이션과 함께 바뀝니다.
- 메인 화면의 캐릭터 3인방을 클릭하면 말풍선 대사, 파티클, 코 장식 변경(Sandlog), 3명 모두 클릭 시 파티 이스터에그가 작동합니다.

### 2. 폴라로이드 갤러리 피드 · 통합 검색 · 인기 순위
- **통합 검색**: 피드와 지도 검색에서 **지역명 · 이름 · 소개글**을 함께 검색할 수 있습니다.
- **캐릭터 ↔ 실제 사진 토글**: 피드와 인기 순위 모두에서 손그림 캐릭터 모드와 실제 사진 모드를 자유롭게 전환합니다.
- **추천 혼합 피드 & 필터**: `추천`(반경 10km 주변 글 + 전국 인기 글 혼합) · `곧 사라져요 / 곧 무너져요` · `최신순` · `전국 인기순` · `추억관`을 제공합니다.
- **인기 순위**: `좋아요 × 1 + 방문 인증 × 3` 기준으로 **현재 순위 · 역대 전체 · 연도별 명예의 전당**을 제공합니다.
- **URL 히스토리 동기화**: 탭 이동(`/?tab=map`, `rank`, `board`, `me`), 게시판 글 상세(`?boardId=`), 게시물 상세(`/post/:id`)가 브라우저 히스토리와 연동되어 모바일 뒤로가기·새로고침이 자연스럽게 동작합니다.

### 3. 지도 탐색 · 상태 필터 · 장소 검색 · 길찾기
- **지도 상태 필터**: 지도 상단 필터 바에서 `전체 / 생존 중 / 녹는 중 / 사라짐`(여름 Sandlog: `전체 / 버티는 중 / 무너지는 중 / 파도가 데려감`)별로 핀과 하단 목록을 즉시 걸러볼 수 있습니다.
- **이 화면 목록 드로어**: 지도 하단에서 현재 화면에 보이는 눈사람·모래성 목록을 펼쳐 바로 이동할 수 있습니다.
- **장소·주소 검색 & 지역 자동 입력**: 등록·위치 설정 화면에서 `장소·주소 검색`(카카오 로컬 → OpenStreetMap Nominatim 폴백)을 지원하며, 위치를 찍거나 내 위치를 누르면 **지역명이 자동으로 채워집니다**.
- **근처 쉴 곳 & 길찾기**: 겨울에는 붕어빵·카페, 여름에는 빙수·카페 핀을 표시하고, 상세 화면에서 **카카오맵 · 네이버지도 길찾기**로 바로 연결합니다.

### 4. 사진 전처리(사람 지우기 AI) · SVG 캐릭터 자동 조합
- **브라우저 온디바이스 사람 지우기** ([src/ui/retouch.js](src/ui/retouch.js)): 사진이 기기 밖으로 나가기 전에 브라우저 안에서 MediaPipe로 사람과 발치 그림자를 찾고([src/lib/people.mjs](src/lib/people.mjs), [src/lib/shadow.mjs](src/lib/shadow.mjs)) [LaMa](public/models/README.md) 모델([src/ui/lama.worker.js](src/ui/lama.worker.js))로 자연스럽게 지웁니다. 잘못 지운 영역은 마스크 브러시로 직접 보정할 수 있습니다.
- **겨울 캐릭터** ([src/lib/snowmoji.mjs](src/lib/snowmoji.mjs)): 사진 속 눈사람 특징(JSON)을 Python AI 서버 + Gemini가 추출하거나 사용자가 선택해 SVG 부품으로 조합합니다(이미지 생성 AI 없이 비용 절감·일관된 그림체).
- **여름 모래성 캐릭터** ([src/lib/noses.mjs](src/lib/noses.mjs)): 표정(`face`)과 코 장식(조약돌·조개·소라·불가사리·체리 등)을 조합해 피드·지도 핀·스티커에 반영합니다.
- **실시간 날씨 배경**: Open-Meteo에서 10km 단위로 현재 날씨(맑음·흐림·비·눈·안개·천둥번개, 낮/밤)를 조회(15분 캐시)해 캐릭터 배경에 표시합니다.
- **바다 친구들**: 겨울 지도 바다에서 해달과 물개, 눈사람이 헤엄칩니다([src/ui/snowSea.mjs](src/ui/snowSea.mjs)). 장식이라 누를 수 없고, 기기에서 움직임 줄이기를 켜면 멈춥니다.
- **눈 쌓인 곳**: 겨울 지도의 **눈 쌓인 곳 보기** 버튼을 누르면 눈사람 표시를 숨기고 지금 쌓인 눈과, 날짜를 골라 닷새 동안 새로 올 눈을 보여 줍니다. 눈사람들이 나무 표지판에 눈이 얼마나 왔는지(올지) 네 단계로 적어 들고 서며(멀리서는 도, 확대하면 시·군, 더 확대하면 동. 땅이나 눈사람을 누르면 그 지역으로 확대), 차림·소품·말은 지역마다 다릅니다([src/ui/snowLocals.mjs](src/ui/snowLocals.mjs)). 눈이 20cm(기상청 대설경보 기준)를 넘으면 눈에 파묻혀 도움을 청하고, 기온이 낮은 곳일수록 둘레에 떨림 표시가 많아집니다. 값은 Open-Meteo가 제공하는 ECMWF IFS 모델(약 9km 격자)의 추정·예보라 가까운 동끼리는 비슷합니다. 전국 932칸을 6시간에 한 번만 조회해 `.uploads/snow-cover.json`에 두고 함께 씁니다. 경계는 통계청 SGIS(공공누리 제1유형) 자료를 [admdongkor](https://github.com/vuski/admdongkor)(CC BY 4.0, 2026-10-01판)가 가공한 것을 단순화했습니다.

### 5. 방문 인증 · 계정 관리 · 소식함 · 커뮤니티 · 신고 관리
- **이중 방문 인증**: 상세 화면에서 **GPS 인증**(정확한 위치 300m, 대략적 위치 1.5km 이내) 또는 **현장 사진 인증**(동의 후 Python AI + Gemini로 동일 대상·신규 촬영 여부 비교)으로 방문 도장을 남깁니다.
- **계정 설정 & 기록 병합**: 카카오 로그인, 일반 아이디/비밀번호 가입·로그인, 게스트→정식 계정 기록 자동 병합을 지원하며, 마이페이지 `계정 설정`에서 **닉네임 변경 · 비밀번호 변경 · 회원 탈퇴**를 처리할 수 있습니다.
- **인앱 소식함**: 내 게시물의 좋아요·방문 도장·댓글·상태 제보와 내 게시판 글의 답변을 헤더 종 아이콘에서 한눈에 확인합니다.
- **게시판 & 신고 관리**: `공지사항 · Q&A · 컴플레인` 게시판과 게시물/댓글 **신고 기능**, **본인 댓글 삭제**를 지원합니다. 매니저(`매니저` 배지)는 공지 작성·글 상단 고정·부적절한 게시물/댓글 정리·**신고 관리함** 처리를 수행할 수 있습니다.

### 6. 프로필 캐릭터 폴라로이드 꾸미기 & 공유 스튜디오
- 배경 색상, 마스킹 테이프, 손글씨 한 줄, 마커 펜 그리기와 함께 **해당 사진의 실제 프로필 캐릭터 스티커(원본 + 7가지 표정 변형)**를 바로 붙여 꾸밀 수 있습니다.
- **전용 공유 페이지 (`/share/[code]`)**: 64비트 암호학적 난수 코드로 스냅샷을 저장해 OG 미리보기 링크를 생성하고, 카카오톡·인스타그램 스토리/DM·Facebook·WhatsApp·X·밴드·이메일·링크 복사·PNG 저장을 지원합니다.

---

## 전체 파이프라인

![Snowlog · Sandlog 전체 파이프라인 및 사이트 화면 구조](docs/pipeline.png)

1. **사진 등록 · 전처리 (브라우저)**: 사진·위치 입력(지역명 자동 조회), 선택 시 온디바이스 사람 지우기(MediaPipe + LaMa) 실행
2. **AI 분석 · 특징 추출 (`:8000` Python + Gemini)**: 눈사람/모래성 판별 및 외형·상태 JSON 추출
3. **SVG 캐릭터 조합 (공통 모듈)**: JSON 특징 → 프론트·백엔드 공통 SVG 부품으로 캐릭터 조합 및 등록 전 예측 미리보기
4. **DB · 사진 저장 (`:4000` Node)**: 메타데이터·특징은 PostgreSQL, `sharp`로 최적화한 JPEG 사진은 `.uploads/`에 저장
5. **날씨 · 물때 수집**: Open-Meteo 기상(15분 DB 캐시) 및 바다 물때·파고(IPv4 폴백) / KHOA 조회
6. **생존 시각 예측**: 겨울 1시간별 잔여 눈 시뮬레이션 / 여름 모래 물기 + 물때 곡선 교차 계산 및 예측 이력 누적
7. **표시 · 공유 · 피드백 루프**: 지도·피드·카운트다운·폴라로이드 공유 노출 → 현장 방문·상태 제보 시 새 관측 시점부터 재예측

---

## 소멸 · 밀물 예측

### ❄️ 겨울 눈사람 융해 예측 ([src/lib/melt.mjs](src/lib/melt.mjs))
최근 상태 기록 시각(없으면 촬영·제작 시각)부터 시간별로 눈의 증감을 누적 계산합니다.

| 입력 요소 | 반영 내용 |
|---|---|
| 눈사람 | 크기(사람 크기 이상 포함), 모양, 단단함, 현재 상태로 초기 눈의 양 추정 |
| 현장 조건 | 양지·반그늘·그늘, 바닥 재질, 주변 구조물, 눈 표면·결빙 상태 |
| 기상 자료 | Open-Meteo 시간별 기온, 지면 온도, 직사광·산란광, 구름, 습도, 이슬점, 바람·돌풍, 비·소나기, 적설·신적설 (과거 92일 + 16일 예보, DB 15분 캐시) |

### 🌊 여름 모래성 물때 예측 ([src/lib/tide.mjs](src/lib/tide.mjs))
촬영 시점 주변 모래의 물기(`젖음` · `축축함` · `마름`)와 해변 물때 예보(국립해양조사원 KHOA API, 미설정·실패 시 Open-Meteo 바다 모델 — Linux VM IPv6 실패 방지를 위한 IPv4 강제 폴백 및 동시 요청 제한 적용) 및 강수 예보를 바탕으로 다음 밀물이 모래성에 닿는 예상 시각 범위를 계산합니다.

---

## 아키텍처 & 기술 스택

![Snowlog · Sandlog 현재 실서버 3계층 아키텍처](docs/architecture.png)

**Next.js 프론트엔드(`:3000`) · 독립 Node.js 백엔드 API 서버(`backend/`, `:4000`) · 독립 Python 3 AI 마이크로서비스(`ai-service/`, `:8000`)**가 KCloud VM 한 대 안에서 **3개 별도 프로세스로 분리 실행**됩니다.

- **실서버 자동 3계층 기동**: KCloud `systemd`가 `next start (:3000)`를 실행하면 [src/instrumentation.ts](src/instrumentation.ts) → [src/lib/auto-services.ts](src/lib/auto-services.ts)가 `:4000`(Node.js)과 `:8000`(Python 3)을 별도 OS 프로세스로 자동 기동·종료 관리합니다(이미 외부에서 실행 중이면 중복 기동하지 않음).
- **장애 대비 폴백**: 백엔드 프로세스가 일시 중단되어도 자동 재기동 및 Next.js 인프로세스 폴백([src/lib/backend-client.ts](src/lib/backend-client.ts))이 동작해 서비스 전체가 멈추지 않습니다.
- **언어 선택 이유**: 날씨·물때 예측 모델(`melt.mjs`, `tide.mjs`)과 캐릭터 조합 스키마(`snowmoji.mjs`)를 프론트·백엔드가 중복 없이 공유하고 I/O 동시성과 소형 VM 메모리 효율을 확보하기 위해 API 서버는 **Node.js**로, 비전 AI 확장성이 필요한 사진 판별·비교는 **Python 3**로 분리했습니다. 상세 구조는 [docs/backend.md](docs/backend.md)를 참고하세요.

| 영역 | 기술 |
|---|---|
| Frontend (`:3000`) | Next.js 16 (App Router), React 19, CSS, SSR OG 메타데이터, `/api` HTTP 프록시, `instrumentation.ts` |
| Backend (`:4000`) | 독립 Node.js HTTP API 서버(`backend/`), 도메인 라우터(`auth`·`posts`·`board`·`reports`·`shares`·`photos`), `/health`, CORS, gzip |
| AI Service (`:8000`) | 독립 Python 3 마이크로서비스(`ai-service/server.py`, 외부 패키지 의존성 없음), Google Gemini API |
| Client On-Device AI | MediaPipe Tasks Vision + ONNX Runtime Web (LaMa 인페인팅, 브라우저 실행) |
| Database & Storage | PostgreSQL (스키마 `001~016`), `pg`, 개발용 PGlite, 로컬 JPEG 파일(`.uploads/`) |
| Map | MapLibre GL JS + OpenFreeMap (WebGL 미지원 시 Leaflet 폴백) |
| Weather, Tide & Geo | Open-Meteo (날씨·바다 IPv4 폴백), KHOA 조석 예보(선택), Kakao OAuth/로컬/공유, OpenStreetMap Nominatim |

---

## 보안 및 성능 최적화

### 보안 하드닝
- **인증 & 비밀번호**: `scrypt` + 랜덤 솔트, 존재하지 않는 아이디에도 동일 연산(`DUMMY_PASSWORD_HASH`)으로 계정 열거(타이밍 공격) 차단, `HttpOnly · SameSite=Lax · Secure` 쿠키, `Origin === BASE_URL` CSRF 검증.
- **다층 Rate Limit**: IP 기반 제한 + **로그인 아이디(username) 단위 분산 브루트포스 차단(10분 8회)** + Gemini 호출(`/api/analyze`, 사진 방문 인증) 전용 엄격 버킷 + GET 순차 열거 제한 + 게스트 시간당 등록·신고 한도.
- **내부 3계층 상호 인증**: 부팅 시 256비트 1회성 랜덤 토큰(`API_INTERNAL_TOKEN`, `AI_INTERNAL_TOKEN`)을 자동 발급해 `:3000 → :4000`(`timingSafeEqual`) 및 `:4000 → :8000`(`hmac.compare_digest`) 내부 통신만 허용.
- **헤더 · 정보 노출 · 디스크 보호**: `Content-Security-Policy` 적용, `X-Powered-By` 제거, 익명 `/api/health` 진단 정보 비노출(매니저 전용), 공유 코드 64비트 난수화, 30일 경과·500건 초과 공유 스냅샷 파일 자동 정리, Slowloris HTTP 타임아웃, `sharp` 픽셀 상한 및 10MB 바디 상한.

### 성능 최적화
- **체감 속도**: 게시물 상세 0ms 즉시 오픈(`preview`), 탭·필터 호버/유휴 프리페치, 피드·순위 SWR 클라이언트 캐시, 지도 탭 Keep-Alive 및 타일·워커 사전 예열.
- **서버·메모리**: DB 복합 인덱스(`015_perf_indexes.sql`), 비시즌·연도 메타 2분 캐시, `sharp.cache` 네이티브 메모리 상한, 256KB 이하 썸네일 48개 LRU 메모리 캐시, 1KB 이상 JSON gzip 압축.
- **반응형 & 60fps**: PC 상단 메뉴 / 모바일 터치 기기 하단 탭 바 분기, `ShareStudio` 오프스크린 캔버스 캐싱 + `rAF` 합성, `Retouch` 마스크 브러시 `rAF` 배칭.

---

## 로컬 실행

Node.js 22+ (24에서 검증) 환경에서 터미널 2개를 사용합니다. 카카오·Gemini 키가 없어도 **게스트 로그인** 또는 **일반 회원가입**으로 모든 기본 기능을 확인할 수 있습니다.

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

**터미널 2 — 마이그레이션(초기 실사·게시판·매니저 시드 포함) 및 3-서버 통합 실행**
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

- [http://localhost:3000](http://localhost:3000)에서 **로그인 → 게스트로 시작하기** 또는 **회원가입**으로 바로 시작할 수 있습니다.
- `.env`의 `BASE_URL`이 실제 접속 주소와 일치해야 저장·공유 요청이 정상 동작합니다. 키 설정과 운영 가이드는 [docs/setup.md](docs/setup.md)에 정리되어 있습니다.

## 자동 배포

운영 서비스([https://snowlog.madcamp-kaist.org/](https://snowlog.madcamp-kaist.org/))는 KCloud VM + Cloudflare Tunnel로 HTTPS 공개됩니다. `main`에 PR이 병합되면 약 1분 간격으로 서버가 스테이징에서 `npm ci` → `npm test` → `npm run build` → PostgreSQL 백업 · `npm run db:migrate` → 3계층 새 버전 교체를 수행하며, 헬스체크 실패 시 이전 버전으로 자동 롤백합니다.

---

## 데이터베이스

[016_reports.sql](db/migrations/016_reports.sql) 기준 서비스 테이블 **15개**, 조회용 뷰 **1개**(`feed`), 마이그레이션 이력 테이블 **1개**(`schema_migrations`)로 구성됩니다.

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
    users ||--o{ reports : files
    snowmen |o--o{ reports : targets
    users |o--o{ board_posts : writes
    board_posts ||--o{ board_replies : has
    users |o--o{ board_replies : replies
```

> `weather_cache`는 좌표를 0.01도 격자로 반올림해 여러 게시물이 공유하는 독립 기상 캐시 테이블입니다.

<details>
<summary>전체 테이블 컬럼 및 마이그레이션 이력 (001 ~ 016)</summary>

| 테이블 | 기본 키 | 주요 컬럼 |
|---|---|---|
| `users` | `id bigint` | `kakao_id text`, `nickname text`, `username text?`, `password_hash text?`, `role text`, `profile_image_url text?`, `created_at timestamptz` |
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
| `reports` | `id bigint` | `target_type text`, `target_id bigint`, `post_id bigint?`, `reporter_id bigint`, `reason text`, `detail text`, `status text`, `created_at timestamptz`, `resolved_at timestamptz?` |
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
- [012_local_auth.sql](db/migrations/012_local_auth.sql) — 일반 아이디/비밀번호 로그인 컬럼(`username`, `password_hash`)
- [013_manager_account.sql](db/migrations/013_manager_account.sql) — 사용자 권한(`role`) 및 매니저 계정 시드
- [014_manager_username.sql](db/migrations/014_manager_username.sql) — 매니저 계정 아이디 정비
- [015_perf_indexes.sql](db/migrations/015_perf_indexes.sql) — 계절·상태·방문·좋아요 조회 복합 인덱스
- [016_reports.sql](db/migrations/016_reports.sql) — 게시물·댓글 신고(`reports`) 및 중복 신고 방지 제약

</details>

---

## API 명세

| 분류 | Method | Endpoint | 설명 | 인증 |
|---|---|---|---|---|
| 헬스체크 | GET | `/api/health`, `:4000/health`, `:8000/health` | 서버 생존 확인(외부 익명 최소 응답, 매니저 상세 진단) | 공개 / 매니저 |
| 인증·계정 | GET / PATCH / DELETE | `/api/me` | 로그인·권한·기록 요약 조회, 닉네임 변경, 회원 탈퇴 | 선택 / 필요 |
| 인증·계정 | POST | `/api/auth/register`, `/api/auth/login`, `/api/me/password` | 일반 회원가입(게스트 승격 포함), 로그인, 비밀번호 변경 | 공개 / 비번변경 필요 |
| 인증·계정 | GET / POST | `/api/auth/kakao`, `/api/guest`, `/api/logout` | 카카오 OAuth(게스트 병합 포함), 게스트 7일 세션, 로그아웃 | 로그아웃만 필요 |
| 소식·검색 | GET | `/api/notifications`, `/api/area`, `/api/places` | 인앱 알림 목록, 좌표→지역명 역지오코딩, 장소·주소 검색 | 알림·지역 필요 |
| 게시물 | GET / POST | `/api/posts` | 피드·통합 검색·지도(`includeGone`)·순위·추억관 조회, 등록 | 조회 공개 / 등록 필요 |
| 게시물 | GET / PUT / DELETE | `/api/posts/:id` | 상세 조회, 수정(작성자), 삭제(작성자·매니저) | 조회 공개 / 변경 권한 |
| 반응·방문 | POST / DELETE | `/api/posts/:id/{like,comment,visit,history}`, `/api/posts/:id/comment/:cid` | 좋아요, 댓글(작성·본인/매니저 삭제), GPS/사진 방문 인증, 상태 제보 | 필요 |
| 예측·날씨 | POST / GET | `/api/preview`, `/api/countdown`, `/api/forecast/:id`, `/api/sky` | 등록 전 예측, 카드 카운트다운, 상세 예측, 실시간 날씨 배경 | preview만 필요 |
| AI | POST | `/api/analyze` | Python AI + Gemini 눈사람/모래성 판별 및 특징 추출 | 필요 |
| 공유·사진 | POST / GET | `/api/shares`, `/api/shares/:code`, `/api/photo/{posts,history,art,pin,share}/:id` | 폴라로이드 공유 스냅샷 발급(64비트 코드) 및 이미지 제공 | 공개 |
| 게시판 | GET / POST / PUT / DELETE | `/api/board`, `/api/board/:id`, `/api/board/:id/reply` | 공지(매니저 고정)·Q&A·컴플레인 목록/상세/작성/답변/해결 | 조회 공개 / 쓰기 필요 |
| 신고 | POST / GET / PATCH | `/api/reports`, `/api/reports/:id` | 게시물·댓글 신고 접수, 매니저 신고함 조회 및 삭제/기각 처리 | 필요 / 조회·처리 매니저 |

---

## 검증

- `npm test` — 융해·물때 예측, 계절 전환, 일러스트, 추천 혼합, 캐릭터·코 조합, 날씨 배경, 방문 인증, 근처 쉴 곳, 사람 지우기·LaMa·그림자 검출 등 **45개 Node.js 단위 테스트**
- `python -m unittest discover -s ai-service -v` — Python AI 마이크로서비스 분석·방문 비교 **5개 단위 테스트**
- `npm run lint` — ESLint 정적 검사 (오류·경고 0건)
- `npm run build` — TypeScript 타입 검사 및 Next.js 프로덕션 빌드
- `npm run test:api` — 로컬 개발 서버 API 스모크 테스트 ([scripts/smoke.mjs](scripts/smoke.mjs))
