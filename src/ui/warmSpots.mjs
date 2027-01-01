// 눈사람 구경 후 몸을 녹일 수 있는 동네 제휴 카페·겨울 간식 예시 데이터
// 지도에서 눈사람이 숫자가 아닌 프로필로 보일 만큼 확대됐을 때만 조용히 표시됩니다.
export const WARM_SPOTS = [
  {
    id: "daejeon-lesser",
    name: "레서 (LESSER)",
    kind: "cafe",
    area: "대전광역시 유성구 어은동",
    address: "대전광역시 유성구 어은로51번길 10",
    lat: 36.3646,
    lng: 127.358,
    menu: "따뜻한 라떼 · 구움과자",
    perk: "Snowlog 화면을 보여주면 따뜻한 음료 500원 할인",
  },
  {
    id: "daejeon-littledelight",
    name: "리틀딜라잇",
    kind: "cafe",
    area: "대전광역시 유성구 어은동",
    address: "대전광역시 유성구 어은로57번길 41",
    lat: 36.3652,
    lng: 127.3596,
    menu: "핫초코 · 겨울 디저트",
    perk: "눈사람 구경 방문 시 아메리카노·핫초코 사이즈업",
  },
  {
    id: "daejeon-interview",
    name: "커피인터뷰",
    kind: "cafe",
    area: "대전광역시 유성구 궁동",
    address: "대전광역시 유성구 한밭대로371번길 25-3",
    lat: 36.3615,
    lng: 127.3482,
    menu: "드립 커피 · 코코아 라떼",
    perk: "겨울 시즌 음료 주문 시 미니 쿠키 증정",
  },
  {
    id: "daejeon-aight",
    name: "에이트 (Aight)",
    kind: "cafe",
    area: "대전광역시 유성구 궁동",
    address: "대전광역시 유성구 한밭대로 458",
    lat: 36.3572,
    lng: 127.3391,
    menu: "베이커리 · 진한 핫초코",
    perk: "Snowlog 제휴 · 핫초코 1,000원 할인",
  },
  {
    id: "daejeon-arcade",
    name: "아케이드 커피 봉명점",
    kind: "cafe",
    area: "대전광역시 유성구 봉명동",
    address: "대전광역시 유성구 온천중로50번길 27",
    lat: 36.3533,
    lng: 127.3421,
    menu: "로스터리 커피 · 초코라떼",
    perk: "따뜻한 음료 1잔당 500원 할인",
  },
  {
    id: "seoul-joseonbingo",
    name: "조선빙고 여의도점",
    kind: "snack",
    area: "서울특별시 영등포구 여의도동",
    address: "서울특별시 영등포구 국제금융로 39 브라이튼 스퀘어",
    lat: 37.5241,
    lng: 126.9298,
    menu: "모찌 붕어빵 · 따뜻한 차",
    perk: "Snowlog 보고 방문 시 붕어빵 1마리 추가",
  },
  {
    id: "seoul-thebung",
    name: "더붕 타임스퀘어",
    kind: "snack",
    area: "서울특별시 영등포구 영등포동",
    address: "서울특별시 영등포구 영중로 15 타임스퀘어",
    lat: 37.5171,
    lng: 126.9032,
    menu: "팥·슈크림 붕어빵 · 어묵",
    perk: "붕어빵 세트 구매 시 따뜻한 유자차 500원 할인",
  },
  {
    id: "busan-geumsong",
    name: "금송덕미 해리단길점",
    kind: "cafe",
    area: "부산광역시 해운대구 우동",
    address: "부산광역시 해운대구 우동1로38번가길 19",
    lat: 35.1649,
    lng: 129.1585,
    menu: "따뜻한 커피 · 겨울 구움과자",
    perk: "Snowlog 제휴 · 따뜻한 음료 500원 할인",
  },
  {
    id: "busan-bibibidang",
    name: "비비비당",
    kind: "cafe",
    area: "부산광역시 해운대구 중동",
    address: "부산광역시 해운대구 달맞이길 239-16",
    lat: 35.1587,
    lng: 129.1816,
    menu: "전통차 · 단팥죽",
    perk: "눈사람 구경 방문 시 단팥죽·전통차 1,000원 할인",
  },
  {
    id: "pyeongchang-rounrou",
    name: "루앤루 베이커리",
    kind: "snack",
    area: "강원특별자치도 평창군 대관령면",
    address: "강원특별자치도 평창군 대관령면 횡계길 3",
    lat: 37.6716,
    lng: 128.7094,
    menu: "갓 구운 빵 · 핫초코",
    perk: "Snowlog 화면 제시 시 따뜻한 아메리카노 500원 할인",
  },
  {
    id: "pyeongchang-cafe655",
    name: "카페 6.55 평창본점",
    kind: "cafe",
    area: "강원특별자치도 평창군 대관령면",
    address: "강원특별자치도 평창군 대관령면 올림픽로 1199",
    lat: 37.6852,
    lng: 128.742,
    menu: "시그니처 라떼 · 겨울 커피",
    perk: "따뜻한 시그니처 음료 500원 할인",
  },
];

export function visibleSpots(bounds, near, area = "", spots = WARM_SPOTS) {
  if (!near || !bounds) return [];
  const [south, north, west, east] = bounds;
  const q = area.trim();
  return spots.filter(
    (s) =>
      s.lat >= south &&
      s.lat <= north &&
      s.lng >= west &&
      s.lng <= east &&
      (!q || s.area.includes(q) || s.address.includes(q) || s.name.includes(q)),
  );
}

export function spotMapUrl(spot) {
  return `https://map.kakao.com/link/map/${encodeURIComponent(spot.name)},${spot.lat},${spot.lng}`;
}
