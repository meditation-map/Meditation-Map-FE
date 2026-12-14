
/**
 * 시설 정보 카탈로그.
 *
 * 관리자 등록 화면과 공개 상세 화면이 같은 목록을 봅니다. 예전에는 관리자가 쉼표로 구분한
 * 자유 문자열을 저장했는데, 상세 화면은 `wifi` 같은 키를 기대하고 있어서 등록해도 아이콘이
 * 붙지 않았습니다. 여기 있는 key 만 저장하도록 바꿔 둘을 하나로 맞춥니다.
 */
export interface FacilityDef {
  key: string;
  label: string;
  /** 자유 입력 시절에 저장된 표기 — 기존 데이터를 키로 되돌릴 때 씁니다. */
  aliases?: string[];
}

export interface FacilityGroup {
  title: string;
  items: FacilityDef[];
}

export const FACILITY_GROUPS: FacilityGroup[] = [
  {
    title: "공간",
    items: [
      { key: "meditation-hall", label: "명상홀", aliases: ["명상실", "선방"] },
      { key: "yoga-room", label: "요가·수련실", aliases: ["요가실", "수련실"] },
      { key: "group-room", label: "단체실", aliases: ["단체 수련실"] },
      { key: "private-room", label: "개인실", aliases: ["1인실", "개인 수련실"] },
      { key: "lounge", label: "라운지", aliases: ["휴게실", "휴게 공간"] },
      { key: "garden", label: "정원·자연", aliases: ["정원", "산책로"] },
      { key: "outdoor", label: "야외 수련장", aliases: ["야외", "야외 공간"] },
      { key: "library", label: "도서·자료", aliases: ["서재", "도서관"] },
    ],
  },
  {
    title: "편의시설",
    items: [
      { key: "wifi", label: "Wi-Fi", aliases: ["와이파이", "wifi", "무선인터넷"] },
      { key: "parking", label: "주차", aliases: ["주차장", "무료주차", "parking"] },
      { key: "locker", label: "사물함", aliases: ["보관함", "짐 보관"] },
      { key: "shower", label: "샤워실", aliases: ["샤워"] },
      { key: "changing-room", label: "탈의실", aliases: ["갱의실"] },
      { key: "restroom", label: "화장실", aliases: ["화장실 완비"] },
      { key: "elevator", label: "엘리베이터", aliases: ["승강기"] },
      { key: "barrier-free", label: "무장애 접근", aliases: ["배리어프리", "휠체어"] },
      { key: "aircon", label: "냉·난방", aliases: ["에어컨", "냉난방"] },
      { key: "water", label: "정수기", aliases: ["음수대"] },
      { key: "charging", label: "충전 가능", aliases: ["콘센트", "충전"] },
    ],
  },
  {
    title: "식음료",
    items: [
      { key: "tea", label: "다과·차", aliases: ["다과", "차", "tea", "티"] },
      { key: "meal", label: "식사 제공", aliases: ["식사", "공양"] },
      { key: "vegan", label: "채식 식단", aliases: ["채식", "비건"] },
    ],
  },
  {
    title: "수련 물품",
    items: [
      { key: "mat", label: "매트 대여", aliases: ["요가매트", "매트"] },
      { key: "cushion", label: "방석 제공", aliases: ["방석", "좌복"] },
      { key: "singing-bowl", label: "싱잉볼", aliases: ["싱잉볼 사용"] },
      { key: "incense", label: "향·아로마", aliases: ["향", "아로마"] },
    ],
  },
  {
    title: "숙박·부대",
    items: [
      { key: "stay", label: "숙박", aliases: ["숙소", "게스트룸"] },
      { key: "temple-stay", label: "템플스테이", aliases: ["템플 스테이"] },
      { key: "sauna", label: "사우나·찜질", aliases: ["사우나", "찜질"] },
    ],
  },
  {
    title: "이용 안내",
    items: [
      { key: "quiet", label: "정숙 구역", aliases: ["묵언", "정숙"] },
      { key: "pet", label: "반려동물 동반", aliases: ["반려동물", "펫 동반"] },
      { key: "kids", label: "아동 동반", aliases: ["아동", "어린이 동반"] },
      { key: "card", label: "카드 결제", aliases: ["카드"] },
      { key: "reservation", label: "예약 필수", aliases: ["사전예약", "예약제"] },
    ],
  },
];

export const FACILITIES: FacilityDef[] = FACILITY_GROUPS.flatMap((g) => g.items);

/** 별칭 대조용 — 대소문자·공백·구분기호를 지운 형태로 비교합니다. */
function normalize(raw: string): string {
  return raw.toLowerCase().replace(/[\s·・.\-_]/g, "");
}

const BY_KEY = new Map(FACILITIES.map((f) => [f.key, f]));

const BY_ALIAS = new Map<string, string>();
for (const f of FACILITIES) {
  BY_ALIAS.set(normalize(f.key), f.key);
  BY_ALIAS.set(normalize(f.label), f.key);
  for (const alias of f.aliases ?? []) BY_ALIAS.set(normalize(alias), f.key);
}

/** 저장된 값을 카탈로그 키로 되돌립니다. 못 알아보면 원본을 그대로 돌려줍니다. */
export function resolveFacilityKey(raw: string): string {
  return BY_ALIAS.get(normalize(raw)) ?? raw;
}

/** 화면에 표시할 이름. 카탈로그에 없는 예전 값은 입력된 그대로 보여줍니다. */
export function facilityLabel(raw: string): string {
  return BY_KEY.get(resolveFacilityKey(raw))?.label ?? raw;
}

export function isKnownFacility(raw: string): boolean {
  return BY_KEY.has(resolveFacilityKey(raw));
}

