/**
 * 전문가 프로필 편집 규칙 (웹 ExpertProfileEditorPage 와 같은 규칙).
 */
import type { ExpertProfileDraft, MeProfile } from "@/services/profile/profileApi";

export function blankExpertDraft(profile: Pick<MeProfile, "displayName" | "username" | "regionIds">): ExpertProfileDraft {
  return {
    name: profile.displayName || profile.username.split("@")[0] || "",
    intro: "",
    degrees: [],
    certificates: [],
    careers: [],
    classTypes: [],
    regionIds: profile.regionIds ?? [],
    hasCenter: false,
    centerName: "",
    centerAddress: "",
    businessRegistrationNumber: "",
    businessOpeningDate: "",
    hidden: false,
  };
}

/** 저장된 값이 있으면 빈 초안 위에 덮어쓴다 */
export function mergeExpertDraft(
  profile: Pick<MeProfile, "displayName" | "username" | "regionIds">,
  saved: Partial<ExpertProfileDraft> | null
): ExpertProfileDraft {
  return { ...blankExpertDraft(profile), ...(saved ?? {}) };
}

/** 활동명·자기소개·지역 1곳 이상이 있어야 저장할 수 있다 */
export function isExpertDraftValid(draft: ExpertProfileDraft): boolean {
  return draft.name.trim().length > 0 && draft.intro.trim().length > 0 && draft.regionIds.length > 0;
}

/** 직접 입력한 분야를 더한다. 비었거나 이미 있으면 그대로 */
export function addCustomClassType(classTypes: string[], raw: string): string[] {
  const name = raw.trim();
  if (!name || classTypes.includes(name)) return classTypes;
  return [...classTypes, name];
}

/** 사업자등록번호 — 숫자와 하이픈만 남긴다 (웹과 같음) */
export function sanitizeBusinessNumber(raw: string): string {
  return raw.replace(/[^\d-]/g, "");
}

/** 개업일자 입력 — 숫자만 받아 YYYY-MM-DD 로 맞춘다 (웹은 date 입력, 앱은 텍스트 입력) */
export function formatOpeningDateInput(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
}

/** 비었거나 실제 있는 날짜(YYYY-MM-DD)면 true */
export function isOpeningDateValid(value: string): boolean {
  if (!value) return true;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, da));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === da;
}
