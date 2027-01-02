# 실행과 운영 준비

Node.js 22+ (24에서 검증) 환경에서 프로젝트 루트를 기준으로 다음 순서로 실행합니다.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd run db:start
```

두 번째 터미널에서도 같은 폴더를 엽니다.

```powershell
npm.cmd run db:migrate
npm.cmd run dev
```

[로컬 화면](http://localhost:3000)에서 **로그인 → 게스트로 시작하기**(또는 **회원가입**) → 눈사람/모래성 등록 → 사진 선택 → 위치 선택 → 저장하기 순으로 확인할 수 있습니다.

- `npm run db:migrate`는 스키마 `001` ~ `016`과 초기 실사 시드(`009`), 기본 게시판 안내 글(`011`), 매니저 계정(`013`, `014`)까지 멱등하게 적용합니다. 개발용 샘플 데이터를 다시 넣을 때만 `npm.cmd run db:seed`를 사용하세요.
- 앱은 `.env`의 `BASE_URL`과 같은 주소로 열어야 쓰기 요청(CSRF `Origin` 검증)이 허용됩니다. 다른 포트를 쓴다면 `BASE_URL`과 실행 포트를 함께 바꾸세요.
- 로컬 PostgreSQL과 포트가 겹치면 `DATABASE_URL`의 `5432`를 빈 포트로 바꿉니다. 개발 서버와 DB는 각각 한 번씩만 켜세요.
- 카메라와 위치는 `localhost` 또는 `HTTPS`에서 기기 권한을 허용해야 합니다. 위치 권한이 없거나 PC에서 위치 찾기가 어려울 때는 지도 위의 **장소·주소 검색**이나 지도 직접 클릭으로 위치를 지정할 수 있습니다.
- 지도는 MapLibre GL JS와 OpenFreeMap 벡터 데이터를 사용하며, WebGL을 사용할 수 없을 때도 Leaflet 지도로 자동 폴백합니다.

## 키 준비

실제 값은 `.env` 또는 배포 서버의 비밀 환경 변수에만 넣고 서버를 다시 실행합니다.

1. [Kakao Developers](https://developers.kakao.com/)에서 앱을 생성합니다. 카카오 로그인을 활성화하고 닉네임 동의 항목을 설정합니다. 리다이렉트 URI는 로컬에서 `http://localhost:3000/api/auth/kakao/callback`, 운영 시 `BASE_URL/api/auth/kakao/callback`입니다.
2. REST API 키는 `KAKAO_REST_API_KEY`, 로그인용 시크릿은 `KAKAO_CLIENT_SECRET`에 저장합니다. 좌표→지역명 자동 입력(`/api/area`)과 장소 검색(`/api/places`)은 카카오 로컬 API를 우선 사용하고, 키가 없거나 실패하면 **OpenStreetMap Nominatim(한국어)**으로 자동 폴백합니다.
3. `NEXT_PUBLIC_KAKAO_JS_KEY`는 지도 렌더링용이 아니라 폴라로이드 공유 스튜디오의 **카카오톡 공유(`Kakao.Share`)** 버튼에 사용됩니다. 비워두면 카카오톡 버튼만 숨겨지고 나머지 공유 기능은 정상 동작합니다.
4. [Google AI Studio](https://aistudio.google.com/apikey)에서 키를 발급해 `GEMINI_API_KEY`에 넣습니다. `GEMINI_MODEL`을 비우면 `gemini-3.8-flash`를 사용합니다. 키가 있으면 Python AI 서버(`:8000`)가 사진 속 눈사람/모래성을 판별하고 특징을 추출해 SVG 캐릭터를 자동 조합하며, 방문 인증 시 현장 사진 동일성 비교에 사용합니다. `AI_DAILY_LIMIT`은 서버 일일 한도입니다.
   - 사진에서 **사람 지우기** 보정에는 API 키가 필요 없습니다. 켜면 브라우저가 처음 한 번 약 70MB를 내려받으며, 사람 검출 모델은 `storage.googleapis.com`에서, LaMa 인페인팅 모델([public/models](../public/models/README.md))은 이 서버에서 내려받아 기기 안에서 실행합니다. `@mediapipe/tasks-vision`은 사용 통계를 보내지 않는 `0.10.35`로 고정했습니다.
5. 운영에는 영구 PostgreSQL의 `DATABASE_URL`, HTTPS `BASE_URL`, 카카오·Gemini 키, 영구 파일 볼륨(`.uploads/`)이 필요합니다. 운영에서는 `db:start`, `db:seed`를 실행하지 않습니다.

## 매니저 계정 & 신고 관리

별도의 숨겨진 관리자 URL 없이 일반 **로그인** 모달에서 전용 매니저 계정으로 로그인합니다.

1. `013_manager_account.sql` · `014_manager_username.sql` 마이그레이션이 `role='manager'` 전용 매니저 계정을 준비합니다.
2. 매니저는 **매니저** 배지가 표시되며, 게시판 공지 작성·상단 고정·해제, Q&A·컴플레인 완료 표시, 부적절한 게시물·댓글·게시판 글·답변 삭제, 그리고 마이페이지의 **신고 관리함**(`/api/reports`) 조회 및 원클릭 삭제·기각 권한을 갖습니다. (다른 사람의 글 내용 수정 불가, 매니저 계정 탈퇴 차단)
3. `ADMIN_KAKAO_IDS`에 적은 카카오 계정도 동일한 매니저 권한과 배지를 갖습니다.
4. **운영 보안 권고**: 배포 후 실서버에서 매니저 계정으로 로그인해 **마이페이지 → 계정 설정 → 비밀번호 변경**으로 초기 비밀번호를 새 강도 높은 비밀번호로 교체하세요.

## 자동 배포 확인

운영 주소는 [Snowlog](https://snowlog.madcamp-kaist.org/)입니다. 운영 서버의 `BASE_URL`은 `https://snowlog.madcamp-kaist.org`이며 카카오 로그인 리다이렉트 URI는 `https://snowlog.madcamp-kaist.org/api/auth/kakao/callback`입니다.

1. KCloud VM의 `snowlog-deploy.timer`가 약 1분마다 GitHub의 `main`을 확인합니다. 커밋이 같으면 실행 중인 앱을 유지합니다.
2. 새 커밋은 별도 스테이징 폴더에서 `npm ci`, `npm test`, `npm run build` 순으로 검증합니다. 이 단계에서 실패하면 기존 버전이 계속 실행됩니다.
3. PostgreSQL을 백업하고 마이그레이션을 적용한 후 새 버전으로 전환합니다. 새 `next start (:3000)`가 뜨면 `src/instrumentation.ts`가 `:4000`(Node 백엔드)과 `:8000`(Python AI)을 별도 프로세스로 자동 기동하고 내부 1회성 토큰으로 연결합니다. 홈과 피드 API 상태 확인에 실패하면 이전 앱으로 자동 롤백합니다. **DB 변경은 자동 복구되지 않으므로 이전 앱에서도 동작하도록 마이그레이션을 작성하세요.**
4. 운영 DB와 `.uploads/` 폴더는 배포 간 유지됩니다. VM 회수에 대비해 DB와 사진을 별도로 백업하세요.

서버 관리자는 VM에서 아래 명령으로 배포한 커밋과 최근 로그를 확인할 수 있습니다.

```sh
sudo cat /opt/snowlog/revision
systemctl status snowlog snowlog-tunnel snowlog-deploy.timer
sudo journalctl -u snowlog-deploy.service -n 50 --no-pager
```

## 구조와 검증

- `src/app`: Next.js App Router 진입점, SSR 메타데이터(`/post/[id]`, `/share/[code]`), `/api` HTTP 프록시
- `src/ui`: React 19 클라이언트 화면(피드·지도·순위·게시판·마이페이지·상세·폴라로이드 공유·신고함·계정 설정)
- `src/lib`: 프론트·백엔드 공통 도메인 모델(`melt.mjs`, `tide.mjs`, `snowmoji.mjs`, `noses.mjs`, `mix.mjs`, `erase.mjs`, `lama.mjs`, `shadow.mjs`) 및 3계층 자동 기동(`auto-services.ts`)
- `backend/`: 독립 Node.js HTTP API 서버(`:4000`) 및 도메인 라우터(`auth`, `posts`, `board`, `reports`, `shares`, `photos`)
- `ai-service/`: 독립 Python 3 AI 마이크로서비스(`:8000`)
- `db/migrations/`: PostgreSQL 스키마 마이그레이션 (`001` ~ `016`)
- 사진은 서버에서 `sharp`로 JPEG 변환하며 EXIF 메타데이터를 제거합니다. 대략적인 위치는 좌표를 소수점 둘째 자리로 반올림해 저장합니다.
- Open-Meteo 시간별 기상 자료는 `0.01`도 격자별로 DB에 15분간 캐시하며, 실패 시 최대 3시간 전 자료를 폴백 표시합니다.
- `npm test`는 융해·물때·캐릭터·혼합·날씨·방문·사람 지우기·LaMa·그림자 등 **45개 Node.js 단위 테스트**, `python -m unittest discover -s ai-service -v`는 **5개 Python AI 테스트**, `npm run test:api`는 로컬 API 스모크 테스트, `npm run lint` · `npm run build`는 정적·빌드 검사를 수행합니다.

## Sandlog(여름)

상단 로고를 누르면 겨울 `Snowlog`와 여름 `Sandlog`가 전환되며, 브라우저 탭 제목과 파비콘(눈사람 ↔ 모래성)도 함께 바뀝니다. 마지막으로 본 계절은 브라우저에 저장됩니다.

- `008` 마이그레이션이 `snowmen`에 `season`(기본값 `winter`)과 `shore`를 추가합니다.
- 계절별 문구·상태·파비콘은 `src/ui/season.js`, 여름 스타일은 `src/ui/summer.css`, 여름 일러스트는 `src/ui/Sand.jsx`와 `public/sand/`, 물때 화면은 `src/ui/Tide.jsx`에 있습니다.
- 모래성 지도의 빙수집과 카페는 `src/ui/coolSpots.mjs`에 있습니다(OpenStreetMap 실제 가게 위치, 비제휴).
- 모래성의 코 9종은 `src/lib/noses.mjs`에 있고 고른 코는 `shore`에 저장됩니다. 코나 캐릭터 그림을 바꾸면 `node scripts/sand-pins.mjs`로 지도 핀을 다시 생성하세요.
- `src/lib/tide.mjs`가 사진 시각과 주변 모래의 물기(`젖음` 0~30분 · `축축함` 30~90분 · `마름`)로 모래성 높이를 추정하고, 물이 다시 그 높이에 닿는 시간을 범위로 계산합니다.
- 물높이는 키 없이 Open-Meteo 바다 모델을 사용하며, Linux VM에서 IPv6(`AAAA`) 응답이 실패하는 문제를 막기 위해 **IPv4 강제 폴백 및 동시 요청 제한(최대 2건)**을 적용했습니다.
- `KHOA_API_KEY`는 선택입니다. [공공데이터포털 조석예보 API](https://www.data.go.kr/data/15156018/openapi.do) Decoding 키를 넣으면 국립해양조사원 예보를 먼저 사용하고, 실패 시 Open-Meteo 바다 모델로 자동 폴백합니다.
- 재미로 보는 추정치입니다. 바닷가 안전 판단에는 공식 물때와 현장 안내를 사용하세요.

## 몰입캠프 제출 전

[참가자 Wiki](https://github.com/madcamp-official/participant-guide/wiki)를 기준으로 팀원 역할과 GitHub 계정을 확정하고, 서비스 링크와 외부 접근 권한을 확인한 뒤 팀 저장소 `main` 브랜치에 병합합니다. 비밀 키(`.env`), 사용자 업로드(`.uploads/`), DB 파일, 대용량 영상은 커밋하지 않습니다.
