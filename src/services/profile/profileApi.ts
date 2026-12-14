/**
 * 내 정보·프로필·전문가 프로필 (웹 profileApi 와 같은 함수 이름·반환 형태).
 * Spring 의 /me·/me/profile·/me/expert-profile 을 Supabase 테이블·RPC 로 대신한다.
 */
import { decode as decodeBase64 } from "@/lib/base64";
import { hasConsentRecord } from "@/components/profile/terms";
import { getSupabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";

export type MeProfile = {
  username: string;
  email: string;
  role: string;
  profileImageUrl: string | null;
  createdAt: string | null;
  displayName: string | null;
  regionIds: string[];
  interests: string[];
  expertProfileId: string | null;
  /** 가입 약관(필수) 동의 기록이 있는지 — auth user_metadata.consents */
  termsAgreed: boolean;
  /** 로그인 공급자 (email · kakao · google …) */
  authProvider: string | null;
  /** 소셜 로그인이 준 이름 (추천 닉네임의 바탕) */
  socialName: string | null;
};

export type ExpertProfileDraft = {
  name: string;
  intro: string;
  degrees: string[];
  certificates: string[];
  careers: string[];
  classTypes: string[];
  regionIds: string[];
  hasCenter: boolean;
  centerName: string;
  centerAddress: string;
  businessRegistrationNumber: string;
  businessOpeningDate: string;
  /** 공개 목록·상세 노출 여부 — true 면 숨김 */
  hidden: boolean;
};

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/**
 * 이번에 로그인한 공급자. app_metadata.provider 는 "처음 가입한" 공급자라,
 * 같은 이메일로 카카오·네이버를 묶으면 네이버로 들어와도 kakao 로 남는다 — 가장 최근에 로그인한 연결 계정을 쓴다.
 */
export function latestProvider(user: {
  app_metadata?: { provider?: unknown };
  identities?: { provider: string; last_sign_in_at?: string | null }[] | null;
}): string | null {
  const identities = user.identities ?? [];
  const latest = [...identities].sort((a, b) => (b.last_sign_in_at ?? "").localeCompare(a.last_sign_in_at ?? ""))[0];
  if (latest?.provider) return latest.provider;
  const first = user.app_metadata?.provider;
  return typeof first === "string" ? first : null;
}

/** iOS 는 http 이미지를 막는다 — 카카오 CDN 등은 https 로도 열려서 바꿔 쓴다 */
export function secureImageUrl(url: string | null | undefined): string | null {
  const u = (url ?? "").trim();
  if (!u) return null;
  return u.startsWith("http://") ? `https://${u.slice("http://".length)}` : u;
}

const asText = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** 소셜 로그인이 준 프로필 사진 (user_metadata → 연결 계정 identity_data 순) */
export function socialAvatarUrl(user: {
  user_metadata?: Record<string, unknown>;
  identities?: { identity_data?: Record<string, unknown> }[] | null;
}): string | null {
  const meta = user.user_metadata ?? {};
  const fromMeta = asText(meta.avatar_url) ?? asText(meta.picture) ?? asText(meta.profile_image);
  if (fromMeta) return secureImageUrl(fromMeta);
  for (const identity of user.identities ?? []) {
    const d = identity.identity_data ?? {};
    const found = asText(d.avatar_url) ?? asText(d.picture) ?? asText(d.profile_image) ?? asText(d.thumbnail_image);
    if (found) return secureImageUrl(found);
  }
  return null;
}

/** 소셜 로그인이 준 이름 (카카오 nickname · 구글 name · 네이버 name …) */
export function socialNameOf(meta: Record<string, unknown> | undefined): string | null {
  const m = meta ?? {};
  return asText(m.name) ?? asText(m.full_name) ?? asText(m.nickname) ?? asText(m.preferred_username) ?? asText(m.user_name);
}

async function requireUserId(): Promise<{
  id: string;
  email: string;
  termsAgreed: boolean;
  authProvider: string | null;
  socialAvatar: string | null;
  socialName: string | null;
}> {
  const { data, error } = await getSupabase().auth.getUser();
  if (!data.user) {
    // 서버에서 계정이 지워졌거나(탈퇴 등) 세션이 무효 — 기기에 남은 로그인을 지워 로그인 화면으로 돌린다
    const status = (error as { status?: number } | null)?.status;
    if (status === 401 || status === 403 || /does not exist|not found|invalid/i.test(error?.message ?? "")) {
      await useAuthStore.getState().logout();
      throw new Error("로그인 정보가 만료됐어요. 다시 로그인해 주세요.");
    }
    throw new Error("로그인이 필요해요.");
  }
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    termsAgreed: hasConsentRecord(data.user.user_metadata),
    authProvider: latestProvider(data.user),
    socialAvatar: socialAvatarUrl(data.user),
    socialName: socialNameOf(data.user.user_metadata),
  };
}

export async function fetchMyProfile(): Promise<MeProfile> {
  const user = await requireUserId();
  const sb = getSupabase();
  const [{ data: profile, error }, { data: expert }] = await Promise.all([
    sb.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    sb.from("experts").select("id").eq("owner_id", user.id).maybeSingle(),
  ]);
  if (error) throw new Error("내 정보를 불러오지 못했어요.");

  // 프로필에 사진이 없으면 소셜 로그인 사진을 쓰고 저장해 둔다
  // (가입 트리거가 사진을 못 넣은 계정 — 테이블보다 먼저 가입했거나 공급자가 다른 키로 준 경우)
  const storedImage = secureImageUrl(profile?.profile_image_url);
  if (profile && !storedImage && user.socialAvatar) {
    void sb.from("profiles").update({ profile_image_url: user.socialAvatar }).eq("id", user.id);
  }

  return {
    username: user.email || user.id,
    email: user.email,
    role: profile?.role ?? "MEMBER",
    profileImageUrl: storedImage ?? user.socialAvatar,
    createdAt: profile?.created_at ?? null,
    displayName: profile?.display_name ?? null,
    regionIds: strings(profile?.region_ids),
    interests: strings(profile?.interests),
    expertProfileId: expert?.id ?? null,
    termsAgreed: user.termsAgreed,
    authProvider: user.authProvider,
    socialName: user.socialName,
  };
}

export async function updateMyProfile(input: { displayName: string; regionIds: string[]; interests: string[] }) {
  const user = await requireUserId();
  const { error } = await getSupabase()
    .from("profiles")
    .update({
      display_name: input.displayName.trim() || null,
      region_ids: input.regionIds,
      interests: input.interests,
    })
    .eq("id", user.id);
  if (error) throw new Error(error.message || "요청을 처리하지 못했어요.");
  return fetchMyProfile();
}

/** 프로필 사진 업로드 → avatars/{uid}/... 공개 URL 을 프로필에 저장 */
export async function uploadMyProfileImage(file: { base64: string; mimeType: string }) {
  const user = await requireUserId();
  const ext = file.mimeType.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `${user.id}/profile-${Date.now()}.${ext}`;
  const sb = getSupabase();
  const { error } = await sb.storage
    .from("avatars")
    .upload(path, decodeBase64(file.base64), { contentType: file.mimeType, upsert: true });
  if (error) throw new Error("사진을 올리지 못했어요.");
  const publicUrl = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  const { error: updateError } = await sb
    .from("profiles")
    .update({ profile_image_url: publicUrl })
    .eq("id", user.id);
  if (updateError) throw new Error("사진을 저장하지 못했어요.");
  return fetchMyProfile();
}

export async function fetchMyExpertProfile(): Promise<Partial<ExpertProfileDraft> | null> {
  const user = await requireUserId();
  const { data, error } = await getSupabase()
    .from("experts")
    .select("data")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) throw new Error("전문가 정보를 불러오지 못했어요.");
  if (!data) return null;
  const d = (data.data ?? {}) as Record<string, unknown>;
  return {
    name: String(d.name ?? ""),
    intro: String(d.intro ?? ""),
    degrees: strings(d.degrees),
    certificates: strings(d.certificates),
    careers: strings(d.careers),
    classTypes: strings(d.classTypes),
    regionIds: strings(d.regionIds),
    hasCenter: Boolean(d.hasCenter),
    centerName: String(d.centerSummary ?? ""),
    centerAddress: String(d.centerAddress ?? ""),
    hidden: d.hidden === true || d.hidden === "true",
  };
}

export async function updateMyExpertProfile(input: ExpertProfileDraft) {
  const { error } = await getSupabase().rpc("upsert_my_expert_profile", {
    draft: { ...input, businessOpeningDate: input.businessOpeningDate || null },
  });
  if (error) throw new Error(error.message || "요청을 처리하지 못했어요.");
  return fetchMyProfile();
}

/**
 * 회원 탈퇴 — 완전 삭제.
 * 1) 내 프로필 사진(avatars/{uid}/…)을 지우고 2) rpc delete_my_account 로 계정(auth.users)과
 *    프로필·찜·전문가 프로필·문의를 지운 뒤 3) 기기의 세션을 지운다.
 * DB 함수는 supabase/migrations/20261202000000_delete_my_account.sql.
 */
export async function deleteMyAccount(): Promise<void> {
  const user = await requireUserId();
  const sb = getSupabase();

  const { data: files } = await sb.storage.from("avatars").list(user.id, { limit: 1000 });
  if (files?.length) {
    await sb.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`));
  }

  const { error } = await sb.rpc("delete_my_account");
  if (error) {
    console.warn("[delete_my_account]", error);
    throw new Error(
      error.code === "PGRST202"
        ? "탈퇴 기능이 아직 서버에 설치되지 않았어요. 관리자에게 문의해 주세요."
        : `탈퇴하지 못했어요. (${error.code ?? "?"}: ${error.message})`
    );
  }
  // 계정이 지워져 서버 세션은 이미 무효 — 기기에 남은 토큰만 지운다
  await sb.auth.signOut({ scope: "local" }).catch(() => undefined);
}

/**
 * 닉네임을 쓸 수 있는지 (다른 회원과 겹치지 않는지). rpc is_nickname_available —
 * supabase/migrations/20261202010000_nickname_available.sql. 서버에 함수가 아직 없으면 막지 않는다.
 */
export async function isNicknameAvailable(nickname: string): Promise<boolean> {
  const { data, error } = await getSupabase().rpc("is_nickname_available", { nickname: nickname.trim() });
  if (error) {
    if (error.code === "PGRST202") return true;
    throw new Error("닉네임을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return data !== false;
}

/** 추천 닉네임 수식어 (nickname_prefixes — supabase/migrations/20261202040000_nickname_prefixes.sql). 테이블이 없으면 빈 목록 */
export async function fetchNicknamePrefixes(): Promise<string[]> {
  const { data, error } = await getSupabase().from("nickname_prefixes").select("word").eq("active", true);
  if (error) return [];
  return (data ?? []).map((r: { word: string }) => r.word);
}
