# 26w-w1-c1-03

## ☃️ 눈사람 지도

> 직접 만든 눈사람이나 길에서 발견한 눈사람의 사진과 위치를 기록하고, 다른 사람들과 공유하며 겨울의 즐거움을 함께 나누는 지도 기반 소셜 플랫폼입니다.

[실행 방법 및 환경 변수](docs/setup.md) · [모바일 시연 화면](docs/mobile.png) · [DB 변경 내역](db/migrations)

![개발용 예시 데이터로 실행한 눈사람 지도](docs/home.png)

### 현재 구현

Next.js와 PostgreSQL로 사진 피드, 전국 지도, 등록·수정·삭제, 댓글·좋아요, 지역 순위, 마이페이지, 상태별 기록과 공유 이미지를 제공합니다. 개발 모드에서는 키 없이 체험 로그인과 OpenStreetMap을 사용할 수 있습니다. 일러스트 여섯 개는 개발용 예시입니다. 카카오 로그인·주소 조회와 Gemini 분석은 별도 키가 필요하며, 실제 계정 검증과 운영 배포는 남아 있습니다.

### 주변 추천과 전국 인기

[추천 피드 화면](docs/near.png) · [겨울 지도 화면](docs/winter.png)

- 추천 탭의 주변 위치 설정에서 GPS를 한 번 사용하거나 지도에서 위치를 선택합니다. 추천 기준점은 현재 화면 세션에서만 유지하고, 조회 요청에는 소수점 셋째 자리까지 반올림한 좌표를 사용합니다.
- 추천에서는 10km 이내의 가까운 글과 전국 좋아요 순 글을 번갈아 표시합니다. 같은 글은 한 번만 보여주고, 위치 미지정 시 최신 글과 전국 인기 글을 섞습니다. 지역 검색은 추천의 주변·최신 후보에만 적용합니다. 사라진 눈사람은 추천에서 제외합니다.
- 등록 위치는 추천 기준점과 독립적으로 선택합니다. GPS와 지도 선택 모두 카카오 지역명을 자동 조회합니다. 주소를 확인할 수 없으면 직접 입력합니다.
- 지도 탭을 열면 위치 권한을 요청하고 허용 시 [내 위치](docs/globe.png)를 스노글로브로 표시합니다. 위치를 확인할 수 없을 때는 전국 지도로 시작합니다. MapLibre GL JS와 [OpenFreeMap](https://openfreemap.org/)으로 크리스마스 지도를 그리며, 눈송이는 지도의 이동과 독립적으로 흩날립니다. 기기의 동작 줄이기 설정을 지원합니다. [확대 화면](docs/zoom.png)에서 프로필을 확인할 수 있습니다.

### 사진과 눈사람 프로필

- 직접 올린 사진은 피드에서 눈사람 일러스트로 표시됩니다. 지도에서는 숫자를 누르면 확대되고, 가까이에서는 원형 프로필이 보입니다. 겹치는 프로필을 누르면 목록에서 선택할 수 있습니다. 상세 화면과 공유 이미지에는 실제 사진을 사용합니다.
- 서버는 사진 중앙의 밝은 부분과 색상으로 눈사람의 비율과 모자·목도리 색을 추정합니다. 사진 배경은 색 단계를 줄여 겨울색으로 표현합니다. 직접 그린 SVG 캐릭터를 사용하며 이 기능에 외부 AI 호출이나 API 키가 필요하지 않습니다. 가운데에 눈사람 한 개가 크게 보이는 사진에서 가장 잘 동작합니다. 여러 눈사람이나 복잡한 배경은 다르게 표현될 수 있습니다.
- 본인이 촬영했거나 공유 및 변형 권한이 있는 사진을 사용하세요. 일러스트는 익명화 수단이 아니며 실제 사진이 공개됩니다. Instagram 링크는 원본 사진을 내려받아 변환하지 않습니다.
- 변환본은 첫 조회 시 생성해 .uploads에 저장하고 게시물을 삭제하거나 대표 사진을 교체하면 함께 정리합니다. GET /api/photo/art/{id}는 피드용 JPEG, GET /api/photo/pin/{id}는 지도용 PNG입니다.

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름 | 학교 | GitHub | 역할 |
|---|---|---|---|
| 이승빈 | KAIST | 미정 | 미정 |
| 이예섬 | 성균관대학교 | 미정 | 미정 |

---

## 기획안

- **주제:** 눈사람의 사진과 위치를 기록하고 공유하는 지도 기반 소셜 플랫폼
- **목적:** 금방 녹아 사라지는 눈사람을 사진, 위치, 변화 과정과 함께 기록하고, 사용자들이 가볍게 즐기고 공유할 수 있는 서비스를 만드는 것
- **핵심 기능:**
  - 웹 촬영, 사진 업로드, 인스타그램 게시물 삽입을 통한 눈사람 등록
  - 지도와 사진 피드에서 눈사람 탐색, 좋아요와 댓글로 소통
  - AI 이미지 분석과 기상 데이터, 자체 융해 모델을 결합한 예상 생존 시간 계산
- **예상 사용자:** 눈사람을 만들거나 발견해 기록하고 공유하고 싶은 사람, 주변의 눈사람을 찾아 구경하고 싶은 사람
- **팀원별 역할:** 미정

### 기획 의도

눈이 오는 날이면 사람들은 눈사람을 만들고 사진을 찍어 친구들에게 공유하곤 합니다. 길을 걷다가 다른 사람이 만들어 놓은 독특한 눈사람을 발견하는 것 역시 겨울에만 즐길 수 있는 소소한 재미입니다.

하지만 눈사람은 시간이 지나면 녹아서 사라지고, 사진을 찍어두더라도 어디에서 만들어졌는지, 다른 곳에는 어떤 눈사람이 있는지 알기 어렵습니다.

**눈사람 지도**는 이러한 일상적인 경험에서 출발한 서비스입니다.

사용자는 자신이 만든 눈사람이나 발견한 눈사람의 사진과 위치를 등록하고, 지도에서 다른 사람들이 등록한 눈사람을 찾아볼 수 있습니다. 좋아요와 댓글을 통해 소통하고, 마음에 드는 눈사람을 직접 찾아가 구경할 수도 있습니다.

또한 눈사람의 사진과 기상 데이터를 활용해 예상 생존 시간을 계산하고, 녹아 사라질 때까지의 변화 과정을 기록할 수 있도록 합니다.

인스타그램 게시물 삽입과 스토리 공유 기능을 통해 기존 SNS와도 연결하며, 사용자들이 가볍게 즐기고 공유할 수 있는 서비스를 만드는 것을 목표로 합니다.

### 문제 정의

| 문제 | 내용 |
|---|---|
| ☃️ **쉽게 사라지는 눈사람** | 눈사람은 시간이 지나거나 기온이 올라가면 녹아 사라집니다. 사진을 남길 수는 있지만, 만들어진 위치와 시간, 변화 과정까지 함께 기록하기는 어렵습니다. |
| 📍 **주변 눈사람 탐색의 어려움** | 다른 사람들이 어디에 어떤 눈사람을 만들었는지 알기 어렵습니다. 지도 기반으로 눈사람의 위치를 공유하면 주변의 다양한 눈사람을 발견하고 구경할 수 있습니다. |
| 📷 **흩어지는 눈사람 기록** | 눈사람 사진은 개인 사진첩, 메신저, SNS 등에 흩어져 있습니다. 이러한 사진을 한곳에서 기록하고 공유할 수 있는 공간을 제공하고자 합니다. |
| ⏳ **눈사람 상태 확인의 어려움** | 등록된 눈사람을 직접 찾아가더라도 이미 녹아서 사라졌을 수 있습니다. 눈사람의 현재 상태와 예상 생존 시간을 제공하여 이러한 문제를 줄이고, 상태 변화 자체를 하나의 재미 요소로 활용하고자 합니다. |

### 기대 효과

눈사람 지도는 겨울철의 작은 즐거움을 기록하고 다른 사람들과 공유할 수 있는 가벼운 소셜 서비스를 지향합니다.

사람들이 지도에서 새로운 눈사람을 발견하고, 직접 방문하거나 댓글과 사진으로 소통하면서 온라인과 오프라인을 연결하는 경험을 제공합니다.

또한 이미 만들어진 외부 API를 활용하는 데 그치지 않고, 지도 기반 공간 검색, 기상 데이터 처리, 이미지 분석, 자체 융해 예측 알고리즘을 구현하며 웹 개발의 전체적인 흐름을 경험하고자 합니다.

### 개발 일정

| 날짜 | 목표 |
|---|---|
| Day 1 | 프로젝트 기획 확정, UI 설계, 개발 환경 및 DB 설계 |
| Day 2 | 사용자 인증, 지도 표시, 사진 피드 구현 |
| Day 3 | 웹 촬영, GPS 위치 조회, 사진 업로드 및 위치 지정 구현 |
| Day 4 | 게시물 상세 페이지, 좋아요, 댓글, 인스타그램 게시물 삽입 구현 |
| Day 5 | 기상 API 및 무료 AI API 연동, 자체 융해 모델 구현 |
| Day 6 | 생존 상태 관리, 인기 순위, SNS 공유 및 UI/UX 개선 |
| Day 7 | 기능 통합, 테스트, 오류 수정 및 배포 |

---

## 기능 명세서

| 기능 | 설명 | 우선순위 |
|---|---|---|
| **사용자 로그인** | 카카오 소셜 로그인을 통한 사용자 인증 | 필수 |
| **웹 직접 촬영** | 웹사이트에서 카메라를 실행해 눈사람을 촬영하고 GPS 기반 위치를 자동으로 등록함 | 필수 |
| **사진 업로드** | 앨범에서 눈사람 사진을 선택하고 지도에서 위치를 직접 지정함 | 필수 |
| **눈사람 지도** | 전국에 등록된 눈사람의 위치를 지도에서 확인하고 개별 게시물을 탐색함 | 필수 |
| **사진 피드** | 등록된 눈사람 사진을 최신순, 인기순, 지역별로 탐색함 | 필수 |
| **눈사람 상세 페이지** | 눈사람의 사진, 이름, 소개, 위치, 등록 날짜 및 현재 상태를 확인함 | 필수 |
| **댓글 및 좋아요** | 다른 사용자의 눈사람에 댓글을 작성하거나 좋아요를 눌러 소통함 | 필수 |
| **인스타그램 게시물 삽입** | 공개 인스타그램 게시물 URL을 입력하여 게시물을 표시하고 지도에서 위치를 지정함 | 선택 (차별화) |
| **생존 상태 기록** | 눈사람의 상태를 생존 중, 녹는 중, 사라짐 등으로 구분하고 업데이트함 | 선택 (차별화) |
| **AI 이미지 분석** | 무료 AI API를 활용해 눈사람의 크기, 형태, 주변 환경 및 현재 상태를 추정함 | 선택 (차별화) |
| **예상 생존 시간 계산** | 이미지 분석 결과와 기상 정보를 자체 융해 모델에 적용하여 예상 생존 시간을 계산함 | 선택 (차별화) |
| **SNS 공유 기능** | 눈사람 사진, 이름, 위치, 예상 생존 시간 등을 포함한 공유용 이미지를 생성함 | 선택 (차별화) |
| **인기 순위** | 좋아요 등을 기반으로 전국 및 지역별 인기 눈사람을 확인함 | 선택 (확장) |
| **마이페이지** | 자신이 등록한 눈사람과 좋아요를 누른 게시물을 확인함 | 미정 |
| **눈사람 아카이브** | 녹아서 사라진 눈사람도 사진과 기록으로 보관하고 다시 확인할 수 있도록 함 | 미정 |

**추가 및 확장 아이디어:** 전국 눈사람 도감, 방문 및 발견 기록, 대학교 및 지역별 눈사람 대항전, 실제 생존 데이터 기반 예측 모델 개선

### 눈사람 등록 방식

| 방식 | 등록 과정 | 위치 구분 |
|---|---|---|
| **웹 직접 촬영** | 스마트폰 카메라 실행 → 사진 촬영 → 동의를 받아 현재 위치 조회 → 좌표와 촬영 시간 등록 → 이름 및 소개 작성 | GPS 기반 위치 |
| **사진 업로드** | 스마트폰 또는 PC에서 사진 선택 → 지도에서 위치 직접 지정 → 제작 또는 촬영 날짜 입력 → 이름 및 소개 작성 | 사용자 지정 위치 |
| **인스타그램 게시물 등록** | 공개 게시물 URL 입력 → 공식 삽입 기능으로 게시물 표시 → 지도에서 위치 직접 지정 → 이름 및 소개 작성 | 사용자 지정 위치 |

- 위치 권한이 거부되거나 위치를 확인하기 어려운 경우에는 지도에서 직접 위치를 지정할 수 있도록 합니다.
- GPS 기반 위치는 위치 정보의 수집 방식을 나타내며, 실제 눈사람의 위치가 완전히 검증되었다는 의미는 아닙니다.

### 눈사람 생존 시간 예측

무료 AI API와 기상 API, 자체 융해 모델을 결합해 예상 생존 시간을 제공합니다.

1. **AI 이미지 분석:** 눈사람의 대략적인 크기와 형태, 주변 환경, 햇빛 노출 가능성, 현재 상태를 추정합니다. 사진만으로 확인하기 어려운 크기, 눈의 단단함 등은 사용자가 직접 입력하거나 수정할 수 있도록 합니다.
2. **기상 정보 수집:** 등록된 위치를 기준으로 현재 및 시간별 예상 기온, 일사량, 풍속, 습도, 강수량을 수집합니다.
3. **자체 융해 모델:** 기온에 따른 눈의 융해량을 계산하는 모델을 기본으로 하고, 눈사람의 크기와 형태, 햇빛, 바람, 강수 등의 환경적 요소를 반영하여 보정합니다. 기상 정보가 변경되면 AI를 다시 호출하지 않고 자체 계산 알고리즘으로 예상 생존 시간을 갱신합니다.
4. **생존 데이터 기록:** 사용자가 눈사람을 다시 방문하여 현재 상태와 사진을 등록하면 기존 기록과 연결합니다. 실제 생존 시간과 예상 생존 시간을 비교하여 향후 융해 모델의 개선에 활용할 수 있습니다.

사진에서 촬영 시각을 읽고, 위치별 [Open-Meteo](https://open-meteo.com/) 시간대별 일사량과 일조 시간을 보여 줍니다. 높이·몸통 지름·형태·단단함과 그늘, 바닥, 눈 상태를 입력하면 최근 관찰 시점부터 열과 강수의 영향을 누적해 소멸 시각을 추정합니다. 상세 화면은 매분 갱신하며 기상 자료는 15분간 재사용합니다. 예보 범위 안에 녹지 않으면 범위 이후로 표시합니다.

> 예상 생존 시간은 정확한 과학적 측정 결과가 아닌 재미를 위한 추정값으로 제공하며, 환경과 기상 예보에 따라 달라질 수 있습니다.

### 직접 구현할 주요 로직

- **지도 기반 공간 검색:** 전국의 눈사람 정보를 한 번에 불러오는 대신 사용자가 보고 있는 지도 범위에 해당하는 게시물을 조회합니다. 지도의 확대 수준에 따라 가까운 눈사람들을 하나의 그룹으로 표시하거나 개별 마커로 표시합니다.
- **눈사람 융해 예측 알고리즘:** AI가 추정한 눈사람의 특징과 기상 정보를 활용하여 자체적으로 예상 융해량과 생존 시간을 계산합니다.
- **기상 데이터 캐싱:** 서로 가까운 위치의 눈사람들이 동일한 기상 데이터를 활용할 수 있도록 구성하여 불필요한 API 호출을 줄입니다.
- **SNS 공유 이미지 생성:** 눈사람 사진, 이름, 위치, 생존 상태 및 서비스 정보를 포함한 공유용 이미지를 자동 생성합니다. 사용자가 이미지를 저장하거나 기기의 공유 기능을 이용하여 인스타그램 등에 공유할 수 있도록 합니다.

### 시스템 구성

| 영역 | 담당 기능 |
|---|---|
| **Frontend** | 지도 기반 탐색 인터페이스, 눈사람 등록 및 사진 촬영, 사진 피드 및 상세 페이지, 좋아요와 댓글, 생존 시간 시각화, SNS 공유 이미지 생성, 모바일 반응형 디자인 |
| **Backend** | 사용자 인증 및 회원 관리, 눈사람 게시물 CRUD, 이미지 업로드 및 저장 관리, 지도 범위에 따른 게시물 검색, 좋아요·댓글 및 인기 순위 관리, 외부 API 연동, 기상 데이터 수집 및 캐싱, 자체 융해 모델을 통한 생존 시간 계산, 눈사람 상태 및 생존 이력 관리 |
| **Database** | [DB 스키마](#db-스키마) 참고 |

### 서비스 운영 및 개인정보 보호

- 사용자 동의를 받은 경우에만 카메라와 위치 정보에 접근합니다.
- 위치 정보는 촬영 및 등록 시 필요한 범위에서만 수집합니다.
- 사용자의 위치를 지속적으로 추적하지 않습니다.
- 민감한 장소의 위치가 공개되지 않도록 등록 위치의 공개 범위를 고려합니다.
- 업로드한 사진과 위치 정보를 수정하거나 삭제할 수 있도록 합니다.
- 부적절한 사진이나 게시물을 신고할 수 있는 기능을 고려합니다.
- AI 및 기상 API의 호출 한도를 관리하고, 무료 사용량 초과 시 유료 API로 자동 전환하지 않도록 합니다.

---

## IA 및 화면 설계서

### UI/UX 방향

겨울과 눈을 연상시키는 흰색과 파스텔 블루를 중심으로 가볍고 귀여운 디자인을 구성합니다.

- 모바일 환경을 중심으로 한 반응형 인터페이스
- 사진과 지도를 중심으로 구성된 메인 화면
- 부드러운 화면 전환 및 애니메이션
- 간소화된 게시물 등록 과정
- 귀여운 눈사람 캐릭터 및 지도 마커
- 생존 상태에 따른 시각적 변화
- 인스타그램 스토리로 공유하기 좋은 이미지 디자인

### 서비스 구조 (IA)

<!-- Figma 링크 또는 이미지 첨부 -->

사진 피드 · 전국 지도 · 인기 순위 → 상세 → 댓글, 좋아요, 공유, 상태 기록 / 로그인 → 등록, 마이페이지

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 사용자 행동 | 비고 |
|---|---|---|---|
| 로그인 | 카카오 로그인 | 소셜 로그인 |  |
| 홈 및 사진 피드 | 눈사람 사진 목록, 정렬 및 지역 구분 | 최신순, 인기순, 지역별 탐색 |  |
| 전국 눈사람 지도 | 지도, 눈사람 마커 및 그룹 | 지도 이동과 확대, 개별 게시물 탐색 |  |
| 눈사람 등록 | 사진 또는 인스타그램 URL, 이름, 소개, 날짜 입력 | 눈사람 정보 작성 및 등록 |  |
| 웹 카메라 촬영 | 카메라 화면 | 눈사람 촬영, 현재 위치 제공 동의 | 카메라 및 위치 권한 필요 |
| 지도 위치 선택 | 지도 | 눈사람 위치 직접 지정 | 위치 권한 거부 시에도 사용 |
| 눈사람 상세 | 사진, 이름, 소개, 위치, 등록 날짜, 현재 상태, 예상 생존 시간, 댓글 | 좋아요, 댓글 작성, 상태 업데이트 |  |
| 인기 순위 | 전국 및 지역별 순위 | 인기 눈사람 확인 |  |
| SNS 공유 이미지 생성 | 공유용 이미지 | 이미지 저장 및 공유 |  |
| 마이페이지 | 등록한 눈사람, 좋아요를 누른 게시물 | 내 활동 확인 |  |

---

## DB 스키마

[002_app.sql](db/migrations/002_app.sql)에서 로그인 세션(sessions), 조회용 뷰(feed), 햇빛과 형태 속성을 추가했습니다.

<!-- ERD 이미지 또는 테이블 정의 -->

### ERD

```mermaid
erDiagram
    users ||--o{ snowmen : "등록한다"
    users ||--o{ comments : "작성한다"
    users ||--o{ likes : "누른다"
    users |o--o{ status_logs : "남긴다"
    snowmen ||--o{ photos : "가진다"
    snowmen ||--o{ comments : "받는다"
    snowmen ||--o{ likes : "받는다"
    snowmen ||--o{ status_logs : "변화한다"
    snowmen ||--o{ ai_analyses : "분석된다"
    snowmen ||--o{ survival_predictions : "예측된다"
    status_logs |o--o{ photos : "첨부한다"
    photos |o--o{ ai_analyses : "사용된다"

    users {
        bigint id PK
        text kakao_id UK
        text nickname
    }
    snowmen {
        bigint id PK
        bigint user_id FK
        text name
        text source "camera, upload, instagram"
        float latitude
        float longitude
        text location_source "gps, manual"
        text status "alive, melting, gone"
        timestamptz made_at
        timestamptz gone_at
    }
    photos {
        bigint id PK
        bigint snowman_id FK
        bigint status_log_id FK
        text image_url
    }
    comments {
        bigint id PK
        bigint snowman_id FK
        bigint user_id FK
        text content
    }
    likes {
        bigint snowman_id PK, FK
        bigint user_id PK, FK
    }
    status_logs {
        bigint id PK
        bigint snowman_id FK
        bigint user_id FK
        text status
        timestamptz observed_at
    }
    ai_analyses {
        bigint id PK
        bigint snowman_id FK
        bigint photo_id FK
        int height_cm
        text sun_exposure
    }
    survival_predictions {
        bigint id PK
        bigint snowman_id FK
        timestamptz predicted_gone_at
        text model_version
    }
    weather_cache {
        numeric grid_lat PK
        numeric grid_lng PK
        timestamptz forecast_at PK
        real temperature_c
    }
```

주요 컬럼만 표시했습니다. 전체 컬럼은 [`db/migrations/001_init.sql`](db/migrations/001_init.sql)에 있습니다. `weather_cache`는 눈사람 하나에 속하지 않고, 눈사람의 좌표를 0.01도(약 1km) 단위로 반올림해 찾습니다.

### 테이블 목록

| 테이블명 | 설명 |
|---|---|
| `users` | 카카오 로그인으로 가입한 사용자 |
| `snowmen` | 눈사람 게시물. 이름, 소개, 등록 방식, 인스타그램 URL, 위치와 지역, 현재 상태 |
| `photos` | 눈사람 사진의 주소. 처음 등록한 사진과 상태 업데이트 사진 |
| `comments` | 댓글 |
| `likes` | 좋아요. 한 사람이 한 눈사람에 한 번만 가능 |
| `status_logs` | 생존 중, 녹는 중, 사라짐으로 이어지는 상태 변화 기록 |
| `ai_analyses` | AI가 사진에서 추정한 크기, 형태, 주변 환경, 햇빛 노출 |
| `survival_predictions` | 융해 모델이 계산한 예상 생존 시간 기록 |
| `weather_cache` | 가까운 눈사람끼리 함께 쓰는 시간별 기상 데이터 |

### 주요 테이블 스키마

```sql
CREATE TABLE users (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kakao_id          TEXT NOT NULL UNIQUE,
  nickname          TEXT NOT NULL,
  profile_image_url TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE snowmen (
  id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id             BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  description         TEXT NOT NULL DEFAULT '',
  is_maker            BOOLEAN NOT NULL DEFAULT true,      -- true: 직접 만듦, false: 길에서 발견함
  source              TEXT NOT NULL CHECK (source IN ('camera', 'upload', 'instagram')),
  instagram_url       TEXT,
  latitude            DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude           DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  location_source     TEXT NOT NULL CHECK (location_source IN ('gps', 'manual')),
  location_visibility TEXT NOT NULL DEFAULT 'exact' CHECK (location_visibility IN ('exact', 'approximate')),
  address             TEXT,
  sido                TEXT,                               -- 시/도 (예: 대전광역시)
  sigungu             TEXT,                               -- 시/군/구 (예: 유성구)
  height_cm           INTEGER CHECK (height_cm > 0),      -- 사용자가 입력하거나 고친 키
  snow_hardness       TEXT CHECK (snow_hardness IN ('soft', 'normal', 'hard')),
  status              TEXT NOT NULL DEFAULT 'alive' CHECK (status IN ('alive', 'melting', 'gone')),
  made_at             TIMESTAMPTZ NOT NULL,               -- 만들었거나 촬영한 시각
  gone_at             TIMESTAMPTZ,                        -- 실제로 사라진 것을 확인한 시각
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- 인스타그램 게시물이면 URL이 꼭 있고, 아니면 URL이 없어야 함
  CHECK ((source = 'instagram') = (instagram_url IS NOT NULL))
);

CREATE TABLE likes (
  snowman_id BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  user_id    BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (snowman_id, user_id)
);
```

---

## API 문서

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | /api/me | 로그인 상태와 기능 설정 | 세션 쿠키 | 닉네임, 기능 플래그 | 선택 |
| GET | /api/auth/kakao, /api/auth/kakao/callback | 카카오 로그인 | OAuth | 리다이렉트 | 공개 |
| POST | /api/demo, /api/logout | 개발용 로그인, 로그아웃 | 쿠키 | 세션 변경 | 로그아웃만 |
| GET | /api/posts | 피드, 범위, 순위 | bounds=남,북,서,동 / sort=popular / area / filter / offset | 목록 | 선택 |
| POST | /api/posts | 등록 | 이름, 사진 또는 URL, 위치, 시각, 특징 | id | 필요 |
| GET | /api/posts/:id | 게시물 상세 | id | 게시물, 댓글, 이력 | 공개 |
| PUT, DELETE | /api/posts/:id | 수정·삭제 | 게시물 또는 빈 객체 | id | 작성자 |
| POST | /api/posts/:id/like, /api/posts/:id/comment | 좋아요, 댓글 | liked 또는 body | 성공 여부 | 필요 |
| POST | /api/posts/:id/history | 변화 기록 | status, photo, estimate | id | 작성자 |
| GET | /api/photo/posts/:id, /api/photo/history/:id | 사진 | 게시물 또는 이력 id | JPEG | 공개 |
| POST | /api/preview | 등록 전 융해 예측 | 위치·크기·환경·시간 | 시간별 예보 기반 추정 | 로그인 |
| GET | /api/forecast/:id | 융해 추정 | id | 예상 시간 | 공개 |
| POST | /api/analyze | 사진 분석 | photo | 특징 | 필요 |
| GET | /api/area | 행정구역 조회 | lat, lng | 지역명 | 필요 |

요청 예시는 [통합 테스트](scripts/smoke.mjs)에서 확인할 수 있습니다.

### 외부 API

| API | 활용 목적 |
|---|---|
| **MapLibre GL JS + OpenFreeMap** | 지도 표시, 눈사람 마커 및 위치 지정 |
| **Kakao Local API** | 좌표를 기반으로 행정구역 및 주소 정보 조회 |
| **Kakao OAuth API** | 카카오 소셜 로그인 |
| **Geolocation API** | 웹에서 사용자 동의를 받아 현재 위치 조회 |
| **MediaDevices API** | 웹 카메라 실행 및 촬영 |
| **Instagram oEmbed API** | 공개 인스타그램 게시물 삽입 |
| **Open-Meteo 또는 기상청 API** | 위치 기반 기온, 일사량, 풍속 및 강수 정보 조회 |
| **Gemini API 등 무료 이미지 분석 API** | 눈사람 이미지 및 주변 환경 분석 |
| **Web Share API** | 지원되는 환경에서 이미지와 게시물 링크 공유 |

외부 API는 무료 이용 범위를 우선적으로 활용합니다. 무료 이용 여부와 호출 한도를 확인한 후 최종적으로 사용할 API를 선정할 예정입니다.

---

## 배포 결과물

- **서비스 URL:** 배포 전
- **시연 자료:** [PC](docs/home.png) · [모바일](docs/mobile.png)

### 실행 방법

[Node.js](https://nodejs.org/) LTS 버전이 필요합니다. 개발용 DB는 `npm install`로 함께 설치되므로 PostgreSQL이나 Docker를 따로 설치하지 않아도 됩니다.

```bash
# 환경 설정 (API 키는 비워 두어도 첫 화면은 실행됩니다)
cp .env.example .env

# 의존성 설치
npm install

# 개발용 DB 실행 (이 터미널은 닫지 않습니다)
npm run db:start
```

새 터미널을 열어 이어서 실행합니다.

```bash
# 테이블 만들기
npm run db:migrate

# 예시 데이터 넣기 (선택)
npm run db:seed

# 실행
npm run dev
```

<http://localhost:3000>을 열어 사진 피드에서 예시 게시물을 확인합니다. 다음부터는 `npm run db:start`와 `npm run dev`만 실행하면 됩니다.

- Windows PowerShell에서 `npm` 실행이 막히면 `npm.cmd`로 바꿔 입력하거나 명령 프롬프트(cmd)를 사용합니다. cmd에서는 `cp` 대신 `copy`를 씁니다.
- 테이블을 바꿀 때는 `db/migrations`에 `002_설명.sql`처럼 새 파일을 추가하고 `npm run db:migrate`를 다시 실행합니다.
- 개발용 DB를 처음부터 다시 만들려면 DB를 끄고 `.pgdata` 폴더를 지웁니다.
- 실제 키가 든 `.env`는 GitHub에 올리지 않습니다.

### 기술 스택

프론트엔드와 백엔드는 Next.js 하나로 만들고, DB는 PostgreSQL을 사용합니다. 사진 파일은 .uploads에 저장합니다. 운영 배포에는 영구 볼륨이 필요합니다.

| 분류 | 사용 기술 |
|---|---|
| Frontend | Next.js (React, TypeScript) / Tailwind CSS |
| Backend | Next.js Route Handlers (Node.js) |
| Database | PostgreSQL (개발용: PGlite) |
| Deployment | Docker 및 제공되는 클라우드 서버 |
| 기타 | 이미지 저장: 무료 이용 범위가 제공되는 Object Storage<br>지도: Kakao Maps<br>AI: Gemini API 등 무료 이미지 분석 API<br>이미지 생성: HTML Canvas |

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것

-
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것

-
-
-

### Try — 다음번에 시도해볼 것

-
-
-

### 팀원별 소감

**이승빈:**

> 

**이예섬:**

> 

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [Software Design Document Best Practices](https://www.atlassian.com/work-management/project-management/design-document)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [기획자 화면설계서 작성법](https://brunch.co.kr/@soup/10)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [무료 Figma 와이어프레임 키트](https://www.figma.com/ko-kr/templates/wireframe-kits/)
- [와이어프레임 실전](https://www.elancer.co.kr/blog/view?seq=164)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [단기 프로젝트 회고 KPT 방법론](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)
