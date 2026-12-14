/**
 * 메인 화면 데이터 — 관리자 배너·광고 모달(promotions) · 추천 프로그램(places.data.programs).
 * promotions 는 supabase/migrations/20261202030000_home_promotions.sql. 테이블이 아직 없으면 빈 목록.
 */
import type { HomeMode, ProgramHighlight } from "@/components/home/homeModel";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { PlaceProgram } from "@/services/meditation/types";

export type Promotion = {
  id: string;
  kind: "banner" | "popup";
  mode: "all" | HomeMode;
  title: string;
  highlight: string | null;
  body: string | null;
  badge: string | null;
  subBadge: string | null;
  imageUrl: string | null;
  periodLabel: string | null;
  ctaLabel: string | null;
  linkUrl: string | null;
};

type PromotionRow = {
  id: string;
  kind: "banner" | "popup";
  mode: "all" | HomeMode;
  title: string;
  highlight: string | null;
  body: string | null;
  badge: string | null;
  sub_badge: string | null;
  image_url: string | null;
  period_label: string | null;
  cta_label: string | null;
  link_url: string | null;
};

/** 지금 노출 중인 배너·팝업 (기간·활성 여부는 DB 권한 규칙이 거른다) */
export async function fetchPromotions(): Promise<Promotion[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("promotions")
    .select("id, kind, mode, title, highlight, body, badge, sub_badge, image_url, period_label, cta_label, link_url")
    .order("sort_order")
    .returns<PromotionRow[]>();
  if (error) return []; // 테이블이 아직 없는 DB 등 — 메인 화면은 배너 없이 그린다
  return (data ?? []).map((r) => ({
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
  }));
}

export const forMode = (list: Promotion[], mode: HomeMode) => list.filter((p) => p.mode === "all" || p.mode === mode);

type ProgramRow = {
  id: string;
  region_id: string;
  name: string | null;
  address: string | null;
  programs: PlaceProgram[] | null;
};

/** 모든 공개 장소의 프로그램 (place_summaries 에는 프로그램이 없어 places 에서 필요한 칸만 받는다) */
export async function fetchProgramHighlights(): Promise<ProgramHighlight[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("places")
    .select("id, region_id, name:data->>name, address:data->>address, programs:data->programs")
    .returns<ProgramRow[]>();
  if (error) return [];
  return (data ?? []).flatMap((row) =>
    (Array.isArray(row.programs) ? row.programs : []).map((program) => ({
      placeId: row.id,
      placeName: row.name ?? "",
      regionId: row.region_id,
      address: row.address ?? "",
      program,
    }))
  );
}
