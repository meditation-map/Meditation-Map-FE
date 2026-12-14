/**
 * 관리자 콘솔 데이터 — Supabase 에 직접 읽고 쓴다 (meditation-map-fe 관리자는 Spring /admin/* 를 불렀다).
 * 쓰기 권한은 RLS "staff writes …" 정책(is_staff())이 막고 연다. 숨긴 행도 보려고 요약 뷰가 아니라 원본 테이블을 읽는다.
 */
import { getSupabase } from "@/lib/supabase";
import type { MeditationExpert, MeditationPlace } from "@/services/meditation/types";
import { demoApi } from "./demoRepository";
import { isAdminDemo } from "./demoMode";

export class AdminError extends Error {}

type Result<T> = { data: T | null; error: { message: string; code?: string } | null };

function must<T>({ data, error }: Result<T>, what: string): T {
  if (error) {
    const hint = error.code === "42501" ? " (권한 없음 — 관리자 계정인지 확인해 주세요)" : "";
    throw new AdminError(`${what}에 실패했어요: ${error.message}${hint}`);
  }
  return data as T;
}

const sb = () => getSupabase();

// ───────────────────────── 번호 ─────────────────────────

/**
 * 새 행 번호 — 숫자로 된 기존 id 중 가장 큰 값 + 1. 기존 id 가 "0007" 처럼 0 으로 채워져 있으면 같은 자릿수로 맞춘다.
 * (Spring 이 하던 "저장 시 번호 자동 부여" 대응. 동시에 둘이 만들면 PK 충돌로 실패하므로 한 번 다시 시도한다)
 */
export function nextNumericId(ids: string[]): string {
  const numeric = ids.filter((id) => /^\d+$/.test(id));
  const max = numeric.reduce((m, id) => Math.max(m, Number(id)), 0);
  const width = numeric.reduce((w, id) => (id.startsWith("0") ? Math.max(w, id.length) : w), 0);
  return String(max + 1).padStart(width, "0");
}

async function insertWithNextId(table: string, build: (id: string) => Record<string, unknown>): Promise<string> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const ids = must(await sb().from(table).select("id"), "번호 확인") as { id: string }[];
    const id = nextNumericId(ids.map((r) => r.id));
    const { error } = await sb().from(table).insert(build(id));
    if (!error) return id;
    if (error.code !== "23505" || attempt === 1) must({ data: null, error }, "등록");
  }
  throw new AdminError("등록에 실패했어요.");
}

// ───────────────────────── 지역 ─────────────────────────

export type AdminRegion = { id: string; name: string };

async function live_listRegions(): Promise<AdminRegion[]> {
  return must(await sb().from("regions").select("id, name").order("sort_order"), "지역 불러오기") as AdminRegion[];
}

// ───────────────────────── 명상지·센터 ─────────────────────────

export type AdminPlaceRow = { id: string; regionId: string; name: string; data: MeditationPlace; updatedAt: string | null };

async function live_listPlaces(): Promise<AdminPlaceRow[]> {
  const rows = must(await sb().from("places").select("id, region_id, data, updated_at").order("id"), "명상지 불러오기") as {
    id: string;
    region_id: string;
    data: MeditationPlace;
    updated_at: string | null;
  }[];
  return rows.map((r) => ({
    id: r.id,
    regionId: r.region_id,
    name: r.data?.name ?? "",
    data: { ...r.data, id: r.id, regionId: r.region_id },
    updatedAt: r.updated_at,
  }));
}

/** id 가 null 이면 새로 등록하고 부여된 id 를 돌려준다 */
async function live_savePlace(id: string | null, data: MeditationPlace): Promise<string> {
  if (id == null) {
    return insertWithNextId("places", (newId) => ({ id: newId, region_id: data.regionId, data: { ...data, id: newId } }));
  }
  must(await sb().from("places").update({ region_id: data.regionId, data: { ...data, id } }).eq("id", id), "저장");
  return id;
}

async function live_deletePlace(id: string): Promise<void> {
  must(await sb().from("places").delete().eq("id", id), "삭제");
}

// ───────────────────────── 전문가 ─────────────────────────

export type AdminExpertRow = { id: string; ownerId: string | null; name: string; data: MeditationExpert; updatedAt: string | null };

/** 사업자등록번호·개업일은 공개 data 가 아니라 expert_verifications(비공개)에 둔다 */
const PRIVATE_EXPERT_KEYS = ["businessRegistrationNumber", "businessOpeningDate"] as const;

async function live_listExperts(): Promise<AdminExpertRow[]> {
  const rows = must(await sb().from("experts").select("id, owner_id, data, updated_at").order("id"), "전문가 불러오기") as {
    id: string;
    owner_id: string | null;
    data: MeditationExpert;
    updated_at: string | null;
  }[];
  const ver = must(
    await sb().from("expert_verifications").select("expert_id, business_registration_number, business_opening_date"),
    "센터 인증 정보 불러오기"
  ) as { expert_id: string; business_registration_number: string | null; business_opening_date: string | null }[];
  const byId = new Map(ver.map((v) => [v.expert_id, v]));
  return rows.map((r) => {
    const v = byId.get(r.id);
    return {
      id: r.id,
      ownerId: r.owner_id,
      name: r.data?.name ?? "",
      data: {
        ...r.data,
        id: r.id,
        // 예전처럼 data 안에 남아 있던 값이 있으면 그걸로 채운다
        businessRegistrationNumber: v?.business_registration_number ?? r.data?.businessRegistrationNumber ?? "",
        businessOpeningDate: v?.business_opening_date ?? r.data?.businessOpeningDate ?? "",
      },
      updatedAt: r.updated_at,
    };
  });
}

async function live_saveExpert(id: string | null, expert: MeditationExpert): Promise<string> {
  const data: Record<string, unknown> = { ...expert };
  for (const k of PRIVATE_EXPERT_KEYS) delete data[k];
  let savedId: string;
  if (id == null) {
    savedId = await insertWithNextId("experts", (newId) => ({ id: newId, data: { ...data, id: newId } }));
  } else {
    must(await sb().from("experts").update({ data: { ...data, id } }).eq("id", id), "저장");
    savedId = id;
  }
  const brn = expert.hasCenter ? expert.businessRegistrationNumber?.trim() || null : null;
  const opened = expert.hasCenter ? expert.businessOpeningDate?.trim() || null : null;
  if (brn || opened) {
    must(
      await sb()
        .from("expert_verifications")
        .upsert({ expert_id: savedId, business_registration_number: brn, business_opening_date: opened, updated_at: new Date().toISOString() }),
      "센터 인증 정보 저장"
    );
  } else {
    must(await sb().from("expert_verifications").delete().eq("expert_id", savedId), "센터 인증 정보 정리");
  }
  return savedId;
}

async function live_deleteExpert(id: string): Promise<void> {
  must(await sb().from("experts").delete().eq("id", id), "삭제");
}

// ───────────────────────── 공지 ─────────────────────────

export type NoticePayload = {
  id?: string;
  category: string;
  title: string;
  date: string;
  summary: string;
  details: { paragraphs: string[]; bullets?: string[]; footer?: string };
};
export type AdminNoticeRow = { id: string; payload: NoticePayload; createdAt: string | null };

async function live_listNotices(): Promise<AdminNoticeRow[]> {
  const rows = must(await sb().from("notices").select("id, payload, created_at").order("id", { ascending: false }), "공지 불러오기") as {
    id: string;
    payload: NoticePayload;
    created_at: string | null;
  }[];
  return rows.map((r) => ({ id: r.id, payload: r.payload, createdAt: r.created_at }));
}

async function live_saveNotice(id: string | null, payload: NoticePayload): Promise<string> {
  if (id == null) return insertWithNextId("notices", (newId) => ({ id: newId, payload: { ...payload, id: newId } }));
  must(await sb().from("notices").update({ payload: { ...payload, id } }).eq("id", id), "저장");
  return id;
}

async function live_deleteNotice(id: string): Promise<void> {
  must(await sb().from("notices").delete().eq("id", id), "삭제");
}

// ───────────────────────── 관심사 ─────────────────────────

export type AdminInterest = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  category: string | null;
  sortOrder: number;
  active: boolean;
};
export type AdminInterestInput = Partial<Omit<AdminInterest, "id">> & { name?: string };

type InterestRow = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  category?: string | null;
  sort_order: number;
  active: boolean;
};

const toInterest = (r: InterestRow): AdminInterest => ({
  id: r.id,
  name: r.name,
  description: r.description,
  imageUrl: r.image_url,
  category: r.category ?? null,
  sortOrder: r.sort_order,
  active: r.active,
});

const toInterestRow = (i: AdminInterestInput) => {
  const row: Record<string, unknown> = {};
  if (i.name !== undefined) row.name = i.name;
  if (i.description !== undefined) row.description = i.description;
  if (i.imageUrl !== undefined) row.image_url = i.imageUrl;
  if (i.category !== undefined) row.category = i.category;
  if (i.sortOrder !== undefined) row.sort_order = i.sortOrder;
  if (i.active !== undefined) row.active = i.active;
  return row;
};

async function live_listInterests(): Promise<AdminInterest[]> {
  return (must(await sb().from("interests").select("*").order("sort_order").order("name"), "관심사 불러오기") as InterestRow[]).map(
    toInterest
  );
}

async function live_createInterest(input: AdminInterestInput): Promise<void> {
  must(await sb().from("interests").insert(toInterestRow(input)), "관심사 등록");
}

async function live_updateInterest(id: string, input: AdminInterestInput): Promise<void> {
  must(await sb().from("interests").update(toInterestRow(input)).eq("id", id), "관심사 저장");
}

async function live_deleteInterest(id: string): Promise<void> {
  must(await sb().from("interests").delete().eq("id", id), "관심사 삭제");
}

// ───────────────────────── 배너·광고 모달 (promotions) ─────────────────────────

export type PromotionKind = "banner" | "popup";
export type PromotionMode = "all" | "yoga" | "meditation";
export type AdminPromotion = {
  id: string;
  kind: PromotionKind;
  mode: PromotionMode;
  title: string;
  highlight: string | null;
  body: string | null;
  badge: string | null;
  subBadge: string | null;
  imageUrl: string | null;
  periodLabel: string | null;
  ctaLabel: string | null;
  linkUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  sortOrder: number;
};
export type AdminPromotionInput = Omit<AdminPromotion, "id">;

type PromotionRow = {
  id: string;
  kind: PromotionKind;
  mode: PromotionMode;
  title: string;
  highlight: string | null;
  body: string | null;
  badge: string | null;
  sub_badge: string | null;
  image_url: string | null;
  period_label: string | null;
  cta_label: string | null;
  link_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  sort_order: number;
};

const toPromotion = (r: PromotionRow): AdminPromotion => ({
  id: r.id,
  kind: r.kind,
  mode: r.mode,
  title: r.title,
  highlight: r.highlight,
  body: r.body,
  badge: r.badge,
  subBadge: r.sub_badge,
  imageUrl: r.image_url,
  periodLabel: r.period_label,
  ctaLabel: r.cta_label,
  linkUrl: r.link_url,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  active: r.active,
  sortOrder: r.sort_order,
});

const toPromotionRow = (p: AdminPromotionInput) => ({
  kind: p.kind,
  mode: p.mode,
  title: p.title,
  highlight: p.highlight,
  body: p.body,
  badge: p.badge,
  sub_badge: p.subBadge,
  image_url: p.imageUrl,
  period_label: p.periodLabel,
  cta_label: p.ctaLabel,
  link_url: p.linkUrl,
  starts_at: p.startsAt,
  ends_at: p.endsAt,
  active: p.active,
  sort_order: p.sortOrder,
});

async function live_listPromotions(): Promise<AdminPromotion[]> {
  return (
    must(await sb().from("promotions").select("*").order("kind").order("sort_order").order("created_at"), "배너 불러오기") as PromotionRow[]
  ).map(toPromotion);
}

async function live_savePromotion(id: string | null, input: AdminPromotionInput): Promise<void> {
  if (id == null) must(await sb().from("promotions").insert(toPromotionRow(input)), "배너 등록");
  else must(await sb().from("promotions").update(toPromotionRow(input)).eq("id", id), "배너 저장");
}

async function live_deletePromotion(id: string): Promise<void> {
  must(await sb().from("promotions").delete().eq("id", id), "배너 삭제");
}

// ───────────────────────── 회원·권한 (DEVELOPER 전용) ─────────────────────────

export type MemberRole = "MEMBER" | "ADMIN" | "DEVELOPER";
export type AdminMember = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  role: MemberRole;
  joinedAt: string;
};

/** 회원 목록 — 직원(ADMIN 포함)은 RLS 로 모든 profiles 를 읽을 수 있다. search 는 이름·이메일 */
async function live_listMembers(search: string): Promise<AdminMember[]> {
  let q = sb().from("profiles").select("id, email, display_name, profile_image_url, role, created_at");
  const s = search.trim().replace(/[%,()]/g, "");
  if (s) q = q.or(`display_name.ilike.%${s}%,email.ilike.%${s}%`);
  const rows = must(await q.order("created_at", { ascending: false }).limit(200), "회원 불러오기") as {
    id: string;
    email: string | null;
    display_name: string | null;
    profile_image_url: string | null;
    role: MemberRole;
    created_at: string;
  }[];
  return rows.map((r) => ({
    id: r.id,
    email: r.email,
    name: r.display_name,
    avatarUrl: r.profile_image_url,
    role: r.role,
    joinedAt: r.created_at,
  }));
}

/** 권한 바꾸기 — 서버 트리거가 DEVELOPER 만, 그리고 본인이 아닐 때만 허용한다 */
async function live_setMemberRole(id: string, role: MemberRole): Promise<void> {
  const { data, error } = await sb().from("profiles").update({ role }).eq("id", id).select("id");
  must({ data, error }, "권한 변경");
  if (!data?.length) throw new AdminError("권한을 바꾸지 못했어요. 개발자(DEVELOPER) 계정인지 확인해 주세요.");
}

// ───────────────────────── 이미지 업로드 ─────────────────────────

/** 카탈로그 버킷(catalog)에 올리고 공개 URL 을 돌려준다. folder 예: "places", "experts", "interests", "promotions" */
async function live_uploadAdminImage(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new AdminError("이미지 파일만 올릴 수 있어요.");
  const ext = (file.name.split(".").pop() || file.type.split("/")[1] || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb().storage.from("catalog").upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    const missing = /bucket not found/i.test(error.message);
    throw new AdminError(
      missing
        ? "이미지 저장소(catalog 버킷)가 아직 없어요. supabase/migrations/20261214000000_admin_console.sql 을 적용해 주세요."
        : `업로드에 실패했어요: ${error.message}`
    );
  }
  return sb().storage.from("catalog").getPublicUrl(path).data.publicUrl;
}

// ───────────────────────── 대시보드 ─────────────────────────

export type AdminCounts = { members: number; places: number; experts: number; regions: number; notices: number; interests: number };

async function count(table: string): Promise<number> {
  const { count: n, error } = await sb().from(table).select("*", { count: "exact", head: true });
  if (error) throw new AdminError(`${table} 개수를 세지 못했어요: ${error.message}`);
  return n ?? 0;
}

async function live_loadCounts(): Promise<AdminCounts> {
  const [members, places, experts, regions, notices, interests] = await Promise.all(
    ["profiles", "places", "experts", "regions", "notices", "interests"].map(count)
  );
  return { members, places, experts, regions, notices, interests };
}

/** 가입 시각 목록 (since 이후). 직원은 RLS 로 모든 profiles 를 읽을 수 있다 */
async function live_listSignupTimes(sinceIso: string): Promise<string[]> {
  const rows = must(
    await sb().from("profiles").select("created_at").gte("created_at", sinceIso).order("created_at").limit(20000),
    "가입 추이 불러오기"
  ) as { created_at: string }[];
  return rows.map((r) => r.created_at);
}

// ───────────────────────── 로컬 둘러보기 ─────────────────────────
// 로컬에서 "둘러보기"로 들어오면 같은 함수가 샘플 데이터(메모리)를 쓴다. 실제 DB 에는 아무것도 보내지 않는다.
const pick =
  <A extends unknown[], R>(live: (...a: A) => Promise<R>, demo: (...a: A) => Promise<R>) =>
  (...a: A): Promise<R> =>
    (isAdminDemo() ? demo : live)(...a);

export const listRegions = pick(live_listRegions, demoApi.listRegions);
export const listPlaces = pick(live_listPlaces, demoApi.listPlaces);
export const savePlace = pick(live_savePlace, demoApi.savePlace);
export const deletePlace = pick(live_deletePlace, demoApi.deletePlace);
export const listExperts = pick(live_listExperts, demoApi.listExperts);
export const saveExpert = pick(live_saveExpert, demoApi.saveExpert);
export const deleteExpert = pick(live_deleteExpert, demoApi.deleteExpert);
export const listNotices = pick(live_listNotices, demoApi.listNotices);
export const saveNotice = pick(live_saveNotice, demoApi.saveNotice);
export const deleteNotice = pick(live_deleteNotice, demoApi.deleteNotice);
export const listInterests = pick(live_listInterests, demoApi.listInterests);
export const createInterest = pick(live_createInterest, demoApi.createInterest);
export const updateInterest = pick(live_updateInterest, demoApi.updateInterest);
export const deleteInterest = pick(live_deleteInterest, demoApi.deleteInterest);
export const listPromotions = pick(live_listPromotions, demoApi.listPromotions);
export const savePromotion = pick(live_savePromotion, demoApi.savePromotion);
export const deletePromotion = pick(live_deletePromotion, demoApi.deletePromotion);
export const uploadAdminImage = pick(live_uploadAdminImage, demoApi.uploadAdminImage);
export const loadCounts = pick(live_loadCounts, demoApi.loadCounts);
export const listSignupTimes = pick(live_listSignupTimes, demoApi.listSignupTimes);
export const listMembers = pick(live_listMembers, demoApi.listMembers);
export const setMemberRole = pick(live_setMemberRole, demoApi.setMemberRole);
