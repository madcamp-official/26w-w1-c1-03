const ADJECTIVES = [
  "포근한",
  "말랑한",
  "동글동글",
  "반짝이는",
  "수줍은",
  "씩씩한",
  "졸린",
  "호기심 많은",
  "뽀송한",
  "달콤한",
  "느긋한",
  "장난꾸러기",
  "새하얀",
  "몽실몽실",
  "깜찍한",
  "도도한",
  "소복한",
  "따뜻한",
  "겨울빛",
  "명랑한",
];

const NOUNS = [
  "눈송이",
  "눈덩이",
  "겨울이",
  "뭉치",
  "눈꽃이",
  "동글이",
  "뽀송이",
  "당근코",
  "눈사람",
  "솜뭉치",
  "눈방울",
  "얼음이",
  "구름이",
  "하양이",
  "꼬마눈",
  "눈별이",
  "눈토끼",
  "설탕이",
  "겨울곰",
  "눈요정",
];

export function randomSnowmanName(rng = Math.random) {
  const pick = (list) => list[Math.floor(rng() * list.length)];
  return `${pick(ADJECTIVES)} ${pick(NOUNS)}`;
}

const SAND_ADJECTIVES = [
  "시원한",
  "파도 기다리는",
  "반짝이는",
  "씩씩한",
  "느긋한",
  "짭짤한",
  "바람 쐬는",
  "장난꾸러기",
  "명랑한",
  "햇볕 쬐는",
  "도도한",
  "호기심 많은",
];
const SAND_NOUNS = [
  "성벽이",
  "철벽이",
  "모래알",
  "조개성",
  "버킷경",
  "파도지기",
  "소라게",
  "첨벙이",
  "불가사리",
  "모래탑",
  "꼬마성",
  "갈매기성",
];
export function randomSandcastleName(rng = Math.random) {
  const pick = (list) => list[Math.floor(rng() * list.length)];
  return `${pick(SAND_ADJECTIVES)} ${pick(SAND_NOUNS)}`;
}
