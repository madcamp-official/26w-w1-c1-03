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
4. [Google AI Studio](https://aistudio.google.com/)에서 무료 사용 가능 여부를 확인한 프로젝트의 GEMINI_API_KEY와 이미지 입력을 지원하는 GEMINI_MODEL 이름을 지정합니다. 사진 분석 버튼을 눌러 전송에 동의한 경우에만 분석합니다. AI_DAILY_LIMIT은 프로세스별 요청 한도이며 재시작하면 초기화됩니다. 과금 방지는 공급자 측 할당량과 결제 설정에서도 관리하세요.
5. 운영에는 영구 PostgreSQL의 DATABASE_URL, HTTPS BASE_URL, 카카오 키, 영구 파일 볼륨이 필요합니다. .uploads에 저장한 JPEG 파일과 DB를 함께 백업하세요. 일회성 파일시스템이나 여러 서버에 배포하려면 먼저 공용 저장소로 전환하세요. 배포 서버에서 npm ci → npm run db:migrate → npm run build → npm start 순으로 실행합니다. 운영에서는 db:start, db:seed를 실행하지 않습니다.

## 구조와 검증

- src/app은 Next.js 진입점과 API Route Handler, src/ui는 클라이언트 화면, src/lib는 DB와 서버 로직, db/migrations는 PostgreSQL 스키마입니다. 002에서 sessions, feed 뷰와 융해 계산용 속성을 추가합니다.
- 사진은 서버에서 JPEG로 변환하며 메타데이터를 제거합니다. 대략적인 위치는 좌표를 소수점 둘째 자리로 반올림하고 지역명 첫 두 단어를 저장합니다. 소개와 사진에 민감한 정보가 노출되지 않도록 주의하세요.
- Open-Meteo 시간별 자료를 0.01도 격자별로 15분간 재사용합니다. 실패 시 최대 3시간 전 자료임을 표시합니다. 과거 최대 92일, 오늘 포함 16일 예보를 사용합니다. 상세창을 보는 동안 매분, 화면 복귀 시 다시 계산합니다. 관측 상태는 자동 변경하지 않습니다. 기존 설치는 npm ci 및 npm run db:migrate 후 다시 실행하세요.
- npm test는 융해 계산, npm run test:api는 localhost:3000 개발 앱에서 임시 체험 계정 두 개로 쓰기 권한과 게시물 수명 주기를 검사합니다. 테스트 게시물은 삭제하고 체험 계정은 남습니다. npm run lint와 npm run build로 정적 검사를 진행합니다.

## 몰입캠프 제출 전

[참가자 Wiki](https://github.com/madcamp-official/participant-guide/wiki)를 기준으로 팀원 역할과 GitHub 계정을 확정하고, 서비스 또는 시연 링크와 외부 접근 권한을 확인한 뒤 팀 저장소 main 브랜치에 병합합니다. 외부 GitHub App 권한이 필요하면 운영진에게 요청합니다. 비밀 키, 사용자 업로드, DB, 대용량 영상은 커밋하지 않습니다.

## 카툰 프로필

Windows x64에서 Python 3.12와 CPU로 실행하는 명령입니다. 별도의 GPU나 유료 API 키 없이 사용할 수 있습니다. 저장소 루트에서 PowerShell로 실행하고 앱을 새로고침하세요.

```powershell
./scripts/setup-profile.ps1
```

- 설치 스크립트가 .snowlog-ai/lite에 가상환경을 만들고 NumPy, LiteRT와 [TensorFlow Lite 스타일 전송 모델](https://blog.tensorflow.org/2020/04/optimizing-style-transfer-to-run-on-mobile-with-tflite.html) 두 개, ONNX Runtime과 [U²-NetP 전경 분리 모델](https://github.com/danielgatis/rembg)을 설치합니다. 모델 파일은 합계 약 7.7MB이고 SHA-256을 검사합니다. 다른 OS에서는 같은 이름의 가중치와 lite/bin/python이 있는 디렉터리를 SNOWLOG_AI_DIR로 지정할 수 있습니다.
- 로그인 후 대표 사진을 선택합니다. 서버는 public/snowlog-styles.png의 그림 6장에서 각각 100차원 스타일 벡터를 추출하고 평균을 냅니다. 사진 전체를 384×384에서 변환한 뒤 원래 비율로 복원합니다. 두 모드 모두 같은 전경 분리와 얼굴 윤곽 추출을 사용합니다. 눈사람만 모드는 원본 배경을 유지하고 사진 전체 모드는 배경까지 색을 단순화하고 선을 그립니다. 눈밭과 경계가 불분명하거나 여러 피사체가 있으면 분리가 부정확할 수 있습니다. 강도 설정은 스타일 혼합과 명암 단계에 반영됩니다. 외부로 사진을 보내지 않습니다. 선택형 Gemini 분석은 별도 기능입니다.
- 등록 전 미리보기는 동일 Node.js 프로세스의 메모리에 최대 1시간, 전체 96건까지 보관합니다. 다른 계정이나 다른 원본 사진에 적용할 수 없습니다. 저장 시 .uploads의 대표 사진 옆에 .ai.art와 .ai.pin으로 보관합니다. 여러 서버에서 운영하려면 공유 저장소와 공용 미리보기 캐시가 필요합니다. 모델이 없을 때는 기존 SVG 방식임을 표시합니다.
- 개발 서버에서 node scripts/profile-smoke.mjs 사진경로 명령으로 실제 모델과 API를 함께 검사합니다. 테스트용 계정과 게시물을 생성하고 검증 후 글을 삭제합니다. 본인에게 사용 권한이 있는 사진만 사용하세요.
