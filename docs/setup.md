# 실행과 운영 준비

Node.js 24에서 확인했습니다. 프로젝트 루트에서 다음 순서로 실행합니다.

```powershell
Copy-Item .env.example .env
npm.cmd ci
npm.cmd run db:start
```

두 번째 터미널에서도 같은 폴더를 엽니다.

```powershell
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev -- --hostname 127.0.0.1
```

[로컬 화면](http://localhost:3000)에서 로그인 → 체험 계정으로 시작 → 눈사람 등록 → 사진 선택 → 위치 선택 → 저장하기 순으로 확인합니다. 체험 계정은 개발 모드에서만 제공하며 다시 로그인하면 별도 계정이 생성됩니다. 시드 명령은 sample- 접두사가 붙은 예시 사용자의 데이터를 교체하므로 개발용 DB에서만 실행하세요. 기존 프로젝트에 001이 적용되어 있으면 db:migrate만 다시 실행합니다.

- 앱은 .env의 BASE_URL과 같은 주소로 열어야 쓰기 요청이 허용됩니다. 다른 포트를 쓴다면 BASE_URL과 실행 포트를 함께 바꾸세요.
- 로컬 PostgreSQL과 포트가 겹치면 DATABASE_URL의 5432를 빈 포트로 바꿉니다. 개발 서버와 DB는 각각 한 번씩만 켜세요.
- 카메라와 위치는 localhost 또는 HTTPS에서 기기 권한을 허용해야 합니다. 직접 촬영은 모바일 브라우저의 파일 입력 capture 기능을 사용하며 PC에서는 파일 선택기가 열릴 수 있습니다. 좌표를 직접 지정할 수도 있습니다.
- 지도는 MapLibre GL JS와 OpenFreeMap 벡터 데이터를 사용합니다. WebGL을 사용할 수 없을 때도 겨울색을 적용한 Leaflet 지도로 표시합니다. 지도 타일, 날씨, 외부 게시물은 인터넷이 필요합니다. 인스타그램 공개 게시물 주소는 /p/ 또는 /reel/ 형식을 지원합니다. 외부 삽입이 차단된 게시물은 표시되지 않습니다. 인스타그램 공유 카드는 외부 원본 사진을 복사하지 않습니다.

## 키 준비

실제 값은 .env 또는 배포 서버의 비밀 환경 변수에만 넣고 서버를 다시 실행합니다.

1. [Kakao Developers](https://developers.kakao.com/)에서 앱을 생성합니다. 카카오 로그인을 활성화하고 닉네임 동의 항목을 설정합니다. 리다이렉트 URI는 로컬에서 http://localhost:3000/api/auth/kakao/callback 이며 운영 시 BASE_URL 뒤에 /api/auth/kakao/callback 을 붙입니다.
2. REST API 키는 KAKAO_REST_API_KEY, 로그인용 시크릿은 KAKAO_CLIENT_SECRET에 저장합니다. 좌표를 행정구역으로 바꾸려면 카카오 로컬 서비스 권한도 확인합니다. 실패하면 지역을 직접 입력합니다.
3. 지도 렌더링에는 카카오 JavaScript 키가 필요하지 않습니다. 지역명 자동 입력에는 카카오 REST API 키가 필요합니다.
4. [Google AI Studio](https://aistudio.google.com/apikey)에서 무료 등급 키를 만들어 .env의 GEMINI_API_KEY= 뒤에 붙여 넣습니다. 개발 서버는 저장하면 바로 반영하고, 배포 서버는 다시 시작합니다. GEMINI_MODEL을 비우면 gemini-3.8-flash를 사용합니다. 키가 있으면 사진을 골랐을 때 Google로 전송해 특징을 읽어 캐릭터를 만듭니다. 무료 등급으로 보낸 사진은 Google 서비스 개선에 쓰일 수 있습니다. AI_DAILY_LIMIT은 서버 전체의 하루 요청 한도이며 재시작하면 초기화됩니다. 모델별 무료 한도와 결제 설정은 Google AI Studio에서 확인하세요.

   사진에서 사람을 지우는 보정에는 키가 필요 없습니다. 켜면 브라우저가 처음 한 번 약 70MB를 내려받습니다. 사람을 찾는 모델은 storage.googleapis.com에서, 지운 자리를 채우는 모델([public/models](../public/models/README.md))은 이 서버에서 받습니다. `@mediapipe/tasks-vision`은 1.x부터 사용 통계를 Google로 보내므로, 보내지 않는 0.10.35로 고정했습니다.
5. 운영에는 영구 PostgreSQL의 DATABASE_URL, HTTPS BASE_URL, 카카오 키, 영구 파일 볼륨이 필요합니다. .uploads에 저장한 JPEG 파일과 DB를 함께 백업하세요. 일회성 파일시스템이나 여러 서버에 배포하려면 먼저 공용 저장소로 전환하세요. 운영에서는 db:start, db:seed를 실행하지 않습니다.

## 관리자 계정

카카오 로그인과 별개인 운영팀 계정입니다. 주소 뒤에 /admin 을 붙여 열고 비밀번호로 로그인합니다.

1. 서버의 .env에 ADMIN_PASSWORD를 12자 이상으로 넣고 앱을 다시 시작합니다. `#`이나 공백이 있으면 따옴표로 감싸세요. 비어 있거나 짧으면 관리자 로그인이 꺼집니다.
2. 비밀번호는 저장소, PR, 채팅에 적지 않습니다.
3. 관리자는 공지를 쓰고, 다른 사람의 게시물, 댓글, 게시판 글, 답변을 지울 수 있습니다. 다른 사람의 글을 수정할 수는 없습니다. ADMIN_KAKAO_IDS에 적은 카카오 계정도 권한이 같습니다.
4. 로그인은 하루 동안 유지되고, 한 IP에서 10분에 5번까지 시도할 수 있습니다. 공용 기기에서는 /admin 에서 로그아웃하세요. 비밀번호를 바꿔도 이미 로그인된 기기는 최대 하루 동안 유지됩니다.

## 자동 배포 확인

운영 주소는 [Snowlog](https://snowlog.madcamp-kaist.org/)입니다. 운영 서버의 `BASE_URL`은 `https://snowlog.madcamp-kaist.org`이며 카카오 로그인 리다이렉트 URI는 `https://snowlog.madcamp-kaist.org/api/auth/kakao/callback`입니다. 로컬에서 카카오 로그인을 테스트하려면 개발용 콜백도 카카오 콘솔에 등록해야 합니다.

1. KCloud VM의 `snowlog-deploy.timer`가 약 1분마다 GitHub의 `main`을 확인합니다. 커밋이 같으면 실행 중인 앱을 유지합니다.
2. 새 커밋은 별도 폴더에서 `npm ci`, `npm test`, `npm run build` 순으로 검증합니다. 이 단계에서 실패하면 기존 버전이 계속 실행됩니다.
3. PostgreSQL을 백업하고 마이그레이션을 적용한 후 새 버전으로 전환합니다. 홈과 피드 API 상태 확인에 실패하면 이전 앱으로 돌아갑니다. **DB 변경은 자동 복구되지 않으므로 이전 앱에서도 동작하도록 마이그레이션을 작성하세요.**
4. 운영 DB와 업로드 폴더는 배포 간 유지됩니다. VM 회수에 대비해 DB와 사진을 별도로 백업하세요.

서버 관리자는 VM에서 아래 명령으로 배포한 커밋과 최근 로그를 확인할 수 있습니다.

```sh
sudo cat /opt/snowlog/revision
systemctl status snowlog snowlog-tunnel snowlog-deploy.timer
sudo journalctl -u snowlog-deploy.service -n 50 --no-pager
```

특정 와이파이에서만 주소를 찾지 못하면 모바일 데이터로 같은 주소를 열어 보세요. 아래 두 조회 결과가 다르면 사용 중인 네트워크의 DNS 캐시 문제일 수 있습니다.

```sh
nslookup snowlog.madcamp-kaist.org
nslookup snowlog.madcamp-kaist.org 1.1.1.1
```

## 구조와 검증

- src/app은 Next.js 진입점과 API Route Handler, src/ui는 클라이언트 화면, src/lib는 DB와 서버 로직, db/migrations는 PostgreSQL 스키마입니다. 002에서 sessions, feed 뷰와 융해 계산용 속성을 추가합니다.
- 사진은 서버에서 JPEG로 변환하며 메타데이터를 제거합니다. 대략적인 위치는 좌표를 소수점 둘째 자리로 반올림하고 지역명 첫 두 단어를 저장합니다. 소개와 사진에 민감한 정보가 노출되지 않도록 주의하세요.
- Open-Meteo 시간별 자료를 0.01도 격자별로 15분간 재사용합니다. 실패 시 최대 3시간 전 자료임을 표시합니다. 과거 최대 92일, 오늘 포함 16일 예보를 사용합니다. 상세창을 보는 동안 매분, 화면 복귀 시 다시 계산합니다. 관측 상태는 자동 변경하지 않습니다. 기존 설치는 npm ci 및 npm run db:migrate 후 다시 실행하세요.
- npm test는 융해 계산, npm run test:api는 localhost:3000 개발 앱에서 임시 체험 계정 두 개로 쓰기 권한과 게시물 수명 주기를 검사합니다. 테스트 게시물은 삭제하고 체험 계정은 남습니다. npm run lint와 npm run build로 정적 검사를 진행합니다.

## Sandlog(여름)

왼쪽 위 로고를 누르면 겨울 Snowlog와 여름 Sandlog가 바뀝니다. 마지막으로 본 계절은 브라우저에 저장합니다. 두 계절은 한 앱이며 로그인, 댓글, 공감, 방문 인증, 지도를 함께 사용합니다.

- 008 마이그레이션이 snowmen에 season(기본값 winter)과 shore를 추가합니다. 기존 글은 모두 겨울 글로 남습니다. 목록 API는 season=summer가 없으면 겨울 글만 돌려줍니다.
- 계절별 문구와 상태는 src/ui/season.js, 여름 색은 src/ui/summer.css, 여름 그림은 src/ui/Sand.jsx와 public/sand, 물때 화면은 src/ui/Tide.jsx에 있습니다.
- 모래성 지도의 빙수집과 카페는 src/ui/coolSpots.mjs에 있습니다. OpenStreetMap에서 가져온 실제 가게 위치이고 제휴 가게는 아닙니다.
- 모래성의 코 9종은 src/lib/noses.mjs에 있고 고른 코는 shore에 저장합니다. 코나 캐릭터 그림을 바꾸면 node scripts/sand-pins.mjs로 지도 핀을 다시 만드세요.
- src/lib/tide.mjs가 사진 시각과 주변 모래의 물기로 모래성 높이의 범위를 잡고, 물이 다시 그 높이에 닿는 시간을 범위로 계산합니다. 젖은 모래는 물이 빠진 지 0~30분, 축축한 모래는 30~90분으로 봅니다. 이 기준은 추정치라 실제 사진으로 맞춰 봐야 합니다.
- 물높이는 키 없이 Open-Meteo 바다 모델을 사용합니다. 해안에서는 실제 물때와 다를 수 있습니다. 바다에서 먼 위치는 계산하지 않습니다.
- KHOA_API_KEY는 선택입니다. [공공데이터포털의 조석예보 API](https://www.data.go.kr/data/15156018/openapi.do)를 신청하고 Decoding 키를 넣으면 국립해양조사원 예보를 먼저 사용합니다. 응답이 없거나 관측소 위치가 맞지 않으면 Open-Meteo로 돌아갑니다.
- GEMINI_API_KEY가 있으면 사진에서 모래의 물기를 읽어 미리 골라 줍니다. 없으면 직접 고릅니다.
- 재미로 보는 추정치입니다. 바닷가 안전 판단에는 공식 물때와 현장 안내를 사용하세요.

## 몰입캠프 제출 전

[참가자 Wiki](https://github.com/madcamp-official/participant-guide/wiki)를 기준으로 팀원 역할과 GitHub 계정을 확정하고, 서비스 또는 시연 링크와 외부 접근 권한을 확인한 뒤 팀 저장소 main 브랜치에 병합합니다. 외부 GitHub App 권한이 필요하면 운영진에게 요청합니다. 비밀 키, 사용자 업로드, DB, 대용량 영상은 커밋하지 않습니다.
