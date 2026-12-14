/**
 * 카탈로그 읽기 (장소·전문가·지역·관심사·공지). 웹의 *Repository 와 같은 함수 이름을 쓴다.
 * 목록은 투영 뷰(가벼움), 상세는 원본 행의 data 전체.
 */
import { getSupabase } from "@/lib/supabase";
import type { MeditationExpert, MeditationPlace, Region } from "../types";
import { mapExpertDetail, mapExpertSummary, mapPlaceDetail, mapPlaceSummary } from "./mappers";

function fail(what: string, error: { message: string }): never {
  throw new Error(`${what} 실패: ${error.message}`);
}

// ─── 장소 ───
export type PlaceDto = MeditationPlace;

export async function fetchPlaces(): Promise<PlaceDto[]> {
  const { data, error } = await getSupabase().from("place_summaries").select("*").order("id");
  if (error) fail("장소 목록", error);
  return (data ?? []).map(mapPlaceSummary);
}

export async function fetchPlacesByRegionId(regionId: string): Promise<PlaceDto[]> {
  if (regionId === "all") return fetchPlaces();
  const { data, error } = await getSupabase()
    .from("place_summaries")
    .select("*")
    .eq("regionId", regionId)
    .order("id");
  if (error) fail("지역 장소 목록", error);
  return (data ?? []).map(mapPlaceSummary);
}

export async function fetchPlaceById(id: string): Promise<PlaceDto | null> {
  const { data, error } = await getSupabase()
    .from("places")
    .select("id, region_id, data")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("장소 상세", error);
  return data ? mapPlaceDetail(data) : null;
}

/**
 * 상세 진입 기록 자리. 웹·Spring 은 조회수를 올리지 않는다(viewCount 는 관리자가 넣는 값이고 인기 정렬에 쓰임).
 * 웹과 같게 아무것도 하지 않는다 — 집계 방식을 정하면 여기서 RPC 를 부른다.
 */
export async function recordPlaceView(_id: string): Promise<void> {}

// ─── 전문가 ───
export type ExpertDto = MeditationExpert;

export async function fetchExperts(): Promise<ExpertDto[]> {
  const { data, error } = await getSupabase().from("expert_summaries").select("*").order("id");
  if (error) fail("전문가 목록", error);
  return (data ?? []).map(mapExpertSummary);
}

export async function fetchExpertsByRegionId(regionId: string): Promise<ExpertDto[]> {
  if (regionId === "all") return fetchExperts();
  const { data, error } = await getSupabase()
    .from("expert_summaries")
    .select("*")
    .contains("regionIds", [regionId])
    .order("id");
  if (error) fail("지역 전문가 목록", error);
  return (data ?? []).map(mapExpertSummary);
}

export async function fetchExpertById(id: string): Promise<ExpertDto | null> {
  const { data, error } = await getSupabase()
    .from("experts")
    .select("id, data")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("전문가 상세", error);
  return data ? mapExpertDetail(data) : null;
}

// ─── 지역 ───
export type RegionDto = Region;

export async function fetchRegions(): Promise<RegionDto[]> {
  const { data, error } = await getSupabase()
    .from("regions")
    .select("id, name, slug")
    .order("sort_order");
  if (error) fail("지역 목록", error);
  return (data ?? []) as RegionDto[];
}

// ─── 관심사 ───
export interface InterestDto {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
  /** 관리자가 정한 묶음 (예: "요가 수련"). 없으면 null */
  category: string | null;
}

type InterestRow = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  active: boolean;
  category?: string | null;
};

/** 노출 중인 관심사만 (RLS 가 active 만 내려 준다). category 칸이 아직 없는 DB 에서도 동작한다 */
export async function fetchInterests(): Promise<InterestDto[]> {
  const base = "id, name, description, image_url, sort_order, active";
  const query = (cols: string) =>
    getSupabase().from("interests").select(cols).eq("active", true).order("sort_order").returns<InterestRow[]>();
  let { data, error } = await query(`${base}, category`);
  if (error?.code === "42703") ({ data, error } = await query(base)); // category 칸이 없는 DB
  if (error) fail("관심사 목록", error);
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    imageUrl: r.image_url,
    sortOrder: r.sort_order,
    active: r.active,
    category: r.category?.trim() || null,
  }));
}

// ─── 공지 ───
export type NoticeDetails = { paragraphs: string[]; bullets?: string[]; footer?: string };
export type NoticeSummary = { id: string; category: string; title: string; date: string; summary: string };
export type NoticeItem = NoticeSummary & { details: NoticeDetails };

export async function fetchNotices(): Promise<NoticeSummary[]> {
  const { data, error } = await getSupabase()
    .from("notice_summaries")
    .select("*")
    .order("id", { ascending: false });
  if (error) fail("공지 목록", error);
  return (data ?? []) as NoticeSummary[];
}

export async function fetchNoticeById(id: string): Promise<NoticeItem | null> {
  const { data, error } = await getSupabase()
    .from("notices")
    .select("id, payload")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("공지 상세", error);
  if (!data) return null;
  const p = (data.payload ?? {}) as Record<string, unknown>;
  const details = (p.details ?? {}) as Partial<NoticeDetails>;
  return {
    id: data.id,
    category: String(p.category ?? ""),
    title: String(p.title ?? ""),
    date: String(p.date ?? ""),
    summary: String(p.summary ?? ""),
    details: {
      paragraphs: Array.isArray(details.paragraphs) ? details.paragraphs.map(String) : [],
      bullets: Array.isArray(details.bullets) ? details.bullets.map(String) : undefined,
      footer: details.footer ? String(details.footer) : undefined,
    },
  };
}

// ─── 문의 ───
export async function submitInquiry(input: { email: string; subject: string; body: string; userId?: string | null }) {
  const { error } = await getSupabase().from("inquiries").insert({
    email: input.email,
    subject: input.subject,
    body: input.body,
    user_id: input.userId ?? null,
  });
  if (error) fail("문의 접수", error);
}
