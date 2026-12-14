/**
 * 로컬 둘러보기용 샘플 데이터 — adminRepository 와 같은 모양의 함수를 메모리 위에서 흉내 낸다.
 * 새로고침하면 처음 상태로 돌아간다. 실제 Supabase 에는 아무것도 보내지 않는다.
 */
import { defaultEventPeriod, todayKstIso } from "@/services/meditation/placeProgramStatus";
import type { MeditationExpert, MeditationPlace } from "@/services/meditation/types";
import type {
  AdminCounts,
  AdminMember,
  MemberRole,
  AdminExpertRow,
  AdminInterest,
  AdminInterestInput,
  AdminNoticeRow,
  AdminPlaceRow,
  AdminPromotion,
  AdminPromotionInput,
  AdminRegion,
  NoticePayload,
} from "./adminRepository";

/** 둘러보기에서 '나'로 보이는 계정 — DEVELOPER */
export const DEMO_USER_ID = "demo-me";

const wait = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), 120));
const now = () => new Date().toISOString();
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const nextId = (ids: string[], width = 0) =>
  String(ids.filter((i) => /^\d+$/.test(i)).reduce((m, i) => Math.max(m, Number(i)), 0) + 1).padStart(width, "0");

const basePlace = (p: Partial<MeditationPlace> & Pick<MeditationPlace, "id" | "regionId" | "name">): MeditationPlace => ({
  shortDescription: "",
  description: "",
  address: "",
  thumbnailUrl: "",
  photos: [],
  hashtags: [],
  themes: [],
  hasTempleStay: false,
  duration: "",
  organization: { name: "" },
  externalLink: "",
  detailSections: [],
  programs: [],
  facilities: [],
  ...p,
});

const event = defaultEventPeriod();
const today = todayKstIso();

const db = {
  regions: [
    { id: "KR-11", name: "서울" },
    { id: "KR-26", name: "부산" },
    { id: "KR-41", name: "경기" },
    { id: "KR-42", name: "강원" },
    { id: "KR-49", name: "제주" },
  ] as AdminRegion[],
  places: [
    basePlace({
      id: "1",
      regionId: "KR-11",
      name: "북촌 고요 명상원",
      venueKind: "명상지",
      discipline: "meditation",
      shortDescription: "한옥 마당에서 하는 **아침 호흡 명상**",
      address: "서울 종로구 계동길 37",
      lat: 37.5826,
      lng: 126.9867,
      admissionFee: "1회 20,000원 · 첫 방문 무료",
      facilities: ["meditation-hall", "garden"],
      detailSections: [{ title: "유의사항", body: "수련 10분 전까지 도착해 주세요." }],
      programs: [
        { id: "1", kind: "event", title: "겨울 새벽 명상 주간", ...event, status: "ongoing", imageUrl: "", bodyFromVenue: "매일 아침 6시 30분", reviews: [], price: 15000 },
        { id: "2", kind: "program", title: "주말 걷기 명상", status: "ongoing", imageUrl: "", bodyFromVenue: "토·일 오전 10시", reviews: [], highlights: ["정원 8명"] },
      ],
    }),
    basePlace({
      id: "2",
      regionId: "KR-26",
      name: "해운대 바다 요가 스튜디오",
      venueKind: "명상센터",
      discipline: "yoga",
      shortDescription: "바다를 보며 하는 선셋 요가",
      address: "부산 해운대구 해운대해변로 264",
      admissionFee: "1회 25,000원",
      programs: [
        { id: "1", kind: "event", title: "가을 선셋 요가", startDate: "2026-10-01", endDate: "2026-10-31", status: "past", imageUrl: "", bodyFromVenue: "", reviews: [] },
      ],
    }),
    basePlace({ id: "3", regionId: "KR-42", name: "평창 숲속 템플스테이", venueKind: "명상지", shortDescription: "하룻밤 산사 체험", address: "강원 평창군 진부면", hidden: true }),
    basePlace({ id: "4", regionId: "KR-49", name: "제주 오름 명상 센터", venueKind: "명상센터", shortDescription: "오름 위 바람 명상", address: "제주 제주시 구좌읍" }),
  ].map((d) => ({ id: d.id, regionId: d.regionId, name: d.name, data: d, updatedAt: daysAgo(3) })) as AdminPlaceRow[],
  experts: [
    {
      id: "1",
      ownerId: null,
      name: "김고요",
      updatedAt: daysAgo(5),
      data: {
        id: "1",
        name: "김고요",
        avatarUrl: "",
        intro: "10년 동안 호흡 명상을 지도했어요.",
        specialties: ["호흡 명상", "바디스캔"],
        regionIds: ["KR-11"],
        degrees: ["OO대학교 심리학 석사"],
        certificates: ["명상지도사 1급"],
        careers: ["고요 명상원 원장"],
        classTypes: ["호흡 명상"],
        hasCenter: true,
        centerSummary: "북촌 고요 명상원",
        centerAddress: "서울 종로구 계동길 37",
        businessRegistrationNumber: "123-45-67890",
        businessOpeningDate: "2018-03-02",
        programs: [],
        reviews: [],
      },
    },
    {
      id: "2",
      ownerId: "owner-demo",
      name: "이바다",
      updatedAt: daysAgo(1),
      data: {
        id: "2",
        name: "이바다",
        avatarUrl: "",
        intro: "바다 앞에서 요가와 명상을 함께해요.",
        specialties: ["빈야사 요가"],
        regionIds: ["KR-26"],
        degrees: [],
        certificates: ["RYT-500"],
        careers: [],
        classTypes: ["요가 니드라"],
        hasCenter: false,
        programs: [],
        reviews: [],
      },
    },
  ] as AdminExpertRow[],
  notices: [
    {
      id: "0002",
      createdAt: daysAgo(2),
      payload: {
        id: "0002",
        category: "업데이트",
        title: "지도에서 행사 중인 곳을 바로 볼 수 있어요",
        date: today,
        summary: "진행 중인 행사가 있는 명상지에 표시가 붙어요",
        details: { paragraphs: ["지도 화면이 새로워졌어요.", "행사 중인 곳을 먼저 확인해 보세요."], bullets: ["행사 표시", "지역 필터"] },
      },
    },
    {
      id: "0001",
      createdAt: daysAgo(20),
      payload: { id: "0001", category: "공지", title: "IRO 가 문을 열었어요", date: "2026-11-25", summary: "전국 명상지를 한곳에서", details: { paragraphs: ["반가워요."] } },
    },
  ] as AdminNoticeRow[],
  interests: [
    { id: "i1", name: "호흡 명상", description: "숨에 집중하는 기본 명상", imageUrl: null, category: "명상", sortOrder: 1, active: true },
    { id: "i2", name: "걷기 명상", description: "천천히 걸으며 감각 깨우기", imageUrl: null, category: "명상", sortOrder: 2, active: true },
    { id: "i3", name: "요가 니드라", description: "누워서 하는 깊은 이완", imageUrl: null, category: "요가", sortOrder: 3, active: true },
    { id: "i4", name: "싱잉볼", description: null, imageUrl: null, category: "소리", sortOrder: 4, active: false },
  ] as AdminInterest[],
  promotions: [
    {
      id: "p1",
      kind: "banner",
      mode: "meditation",
      title: "겨울 새벽 명상 주간",
      highlight: null,
      body: "북촌 한옥에서 맞는 아침",
      badge: "이번 주 행사",
      subBadge: null,
      imageUrl: null,
      periodLabel: null,
      ctaLabel: null,
      linkUrl: "/place/1",
      startsAt: null,
      endsAt: null,
      active: true,
      sortOrder: 0,
    },
    {
      id: "p2",
      kind: "popup",
      mode: "all",
      title: "처음 오셨나요?",
      highlight: "첫 수업 무료",
      body: "가입하고 가까운 명상지를 찾아보세요",
      badge: null,
      subBadge: null,
      imageUrl: null,
      periodLabel: "~ 12.31까지",
      ctaLabel: "명상지 둘러보기",
      linkUrl: "/map",
      startsAt: null,
      endsAt: null,
      active: false,
      sortOrder: 0,
    },
  ] as AdminPromotion[],
  members: [
    { id: "demo-me", email: "dev@iro.local", name: "나 (둘러보기)", avatarUrl: null, role: "DEVELOPER", joinedAt: daysAgo(30) },
    { id: "m2", email: "ops@iro.local", name: "운영팀 김", avatarUrl: null, role: "ADMIN", joinedAt: daysAgo(20) },
    { id: "m3", email: "user1@example.com", name: "고요한바람", avatarUrl: null, role: "MEMBER", joinedAt: daysAgo(4) },
    { id: "m4", email: "user2@example.com", name: "새벽빛숲", avatarUrl: null, role: "MEMBER", joinedAt: daysAgo(1) },
  ] as AdminMember[],
  // 최근 1년 가입 — 최근일수록 많게
  signups: Array.from({ length: 180 }, (_, i) => daysAgo(Math.floor(Math.pow(i / 180, 1.6) * 360))),
};

export const demoApi = {
  listRegions: async () => wait(db.regions),
  listPlaces: async () => wait(db.places),
  savePlace: async (id: string | null, data: MeditationPlace) => {
    const newId = id ?? nextId(db.places.map((p) => p.id));
    const row: AdminPlaceRow = { id: newId, regionId: data.regionId, name: data.name, data: { ...data, id: newId }, updatedAt: now() };
    db.places = id ? db.places.map((p) => (p.id === id ? row : p)) : [...db.places, row];
    return wait(newId);
  },
  deletePlace: async (id: string) => {
    db.places = db.places.filter((p) => p.id !== id);
    return wait(undefined);
  },
  listExperts: async () => wait(db.experts),
  saveExpert: async (id: string | null, expert: MeditationExpert) => {
    const newId = id ?? nextId(db.experts.map((e) => e.id));
    const old = db.experts.find((e) => e.id === id);
    const row: AdminExpertRow = { id: newId, ownerId: old?.ownerId ?? null, name: expert.name, data: { ...expert, id: newId }, updatedAt: now() };
    db.experts = id ? db.experts.map((e) => (e.id === id ? row : e)) : [...db.experts, row];
    return wait(newId);
  },
  deleteExpert: async (id: string) => {
    db.experts = db.experts.filter((e) => e.id !== id);
    return wait(undefined);
  },
  listNotices: async () => wait([...db.notices].sort((a, b) => b.id.localeCompare(a.id))),
  saveNotice: async (id: string | null, payload: NoticePayload) => {
    const newId = id ?? nextId(db.notices.map((n) => n.id), 4);
    const row: AdminNoticeRow = { id: newId, payload: { ...payload, id: newId }, createdAt: id ? (db.notices.find((n) => n.id === id)?.createdAt ?? now()) : now() };
    db.notices = id ? db.notices.map((n) => (n.id === id ? row : n)) : [row, ...db.notices];
    return wait(newId);
  },
  deleteNotice: async (id: string) => {
    db.notices = db.notices.filter((n) => n.id !== id);
    return wait(undefined);
  },
  listInterests: async () => wait([...db.interests].sort((a, b) => a.sortOrder - b.sortOrder)),
  createInterest: async (input: AdminInterestInput) => {
    db.interests.push({
      id: `i${Date.now()}`,
      name: input.name ?? "",
      description: input.description ?? null,
      imageUrl: input.imageUrl ?? null,
      category: input.category ?? null,
      sortOrder: input.sortOrder ?? 0,
      active: input.active ?? true,
    });
    return wait(undefined);
  },
  updateInterest: async (id: string, input: AdminInterestInput) => {
    db.interests = db.interests.map((i) => (i.id === id ? { ...i, ...input } : i));
    return wait(undefined);
  },
  deleteInterest: async (id: string) => {
    db.interests = db.interests.filter((i) => i.id !== id);
    return wait(undefined);
  },
  listPromotions: async () => wait(db.promotions),
  savePromotion: async (id: string | null, input: AdminPromotionInput) => {
    db.promotions = id
      ? db.promotions.map((p) => (p.id === id ? { ...input, id } : p))
      : [...db.promotions, { ...input, id: `p${Date.now()}` }];
    return wait(undefined);
  },
  deletePromotion: async (id: string) => {
    db.promotions = db.promotions.filter((p) => p.id !== id);
    return wait(undefined);
  },
  /** 둘러보기에서는 파일을 올리지 않고 이 브라우저 안에서만 보이는 주소를 쓴다 */
  uploadAdminImage: async (file: File, _folder: string) => wait(URL.createObjectURL(file)),
  loadCounts: async (): Promise<AdminCounts> =>
    wait({
      members: 1240,
      places: db.places.length,
      experts: db.experts.length,
      regions: db.regions.length,
      notices: db.notices.length,
      interests: db.interests.length,
    }),
  listMembers: async (search: string) => {
    const s = search.trim().toLowerCase();
    return wait(db.members.filter((m) => !s || `${m.name ?? ""} ${m.email ?? ""}`.toLowerCase().includes(s)));
  },
  setMemberRole: async (id: string, role: MemberRole) => {
    if (id === DEMO_USER_ID) throw new Error("내 권한은 직접 바꿀 수 없어요. 다른 개발자에게 요청해 주세요.");
    db.members = db.members.map((m) => (m.id === id ? { ...m, role } : m));
    return wait(undefined);
  },
  listSignupTimes: async (sinceIso: string) => wait(db.signups.filter((t) => t >= sinceIso).sort()),
};
