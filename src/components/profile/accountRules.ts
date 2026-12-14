/**
 * 로그인·가입·온보딩·마이페이지에서 쓰는 순수 규칙 (웹 ProfilePage 에서 뽑아냄).
 */
import type { MeProfile } from "@/services/profile/profileApi";

export const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmailFormatValid(email: string): boolean {
  return EMAIL_FORMAT_REGEX.test(email.trim());
}

/** 웹과 같은 비밀번호 정책 — 8자 이상, 영문+숫자 포함. 통과하면 null */
export function passwordPolicyError(p: string): string | null {
  if (!p) return null;
  if (p.length < 8) return "8자 이상이어야 합니다";
  if (!/[a-zA-Z]/.test(p)) return "영문이 포함되어야 합니다";
  if (!/[0-9]/.test(p)) return "숫자가 포함되어야 합니다";
  return null;
}

export function meetsPasswordPolicy(p: string): boolean {
  return p.length > 0 && passwordPolicyError(p) === null;
}

/** Supabase 가입 오류 문구를 사용자 문구로 바꾼다 */
export function signUpErrorMessage(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("already registered") || m.includes("already been registered") || m.includes("user already exists")) {
    return "이미 가입된 이메일입니다.";
  }
  if (m.includes("password")) return "비밀번호를 다시 확인해 주세요.";
  if (m.includes("email") && m.includes("invalid")) return "이메일 형식이 아닙니다";
  return raw || "회원가입에 실패했습니다.";
}

/**
 * 로그인 뒤 가입 마무리(약관·이름·관심사·지역)를 띄울지.
 * 웹은 가입 단계에서 받았지만 앱은 소셜·이메일 가입 모두 로그인 뒤에 한 번에 받는다.
 */
export function needsOnboarding(
  profile: Pick<MeProfile, "displayName" | "interests" | "termsAgreed"> | null | undefined
): boolean {
  if (!profile) return false;
  return !profile.termsAgreed || !profile.displayName?.trim() || (profile.interests ?? []).length === 0;
}

/** 이메일 앞부분 (이름 기본값) */
export function emailLocalPart(email: string | null | undefined): string {
  const e = (email ?? "").trim();
  return e.includes("@") ? e.split("@")[0] : e;
}

/** 마이페이지에 보일 이름 — 웹과 같이 표시 이름 > 계정 > 이메일 > "명상가", @ 뒤는 자른다 */
export function profileDisplayName(profile: Pick<MeProfile, "displayName" | "username"> | null, sessionEmail: string | null): string {
  const source = profile?.displayName || profile?.username || sessionEmail || "명상가";
  return source.includes("@") ? source.split("@")[0] : source;
}

export function profileInitial(name: string): string {
  return (name.trim()[0] ?? "명").toUpperCase();
}

export function memberSinceYear(createdAt: string | null | undefined, now = new Date()): number {
  if (!createdAt) return now.getFullYear();
  const y = new Date(createdAt).getFullYear();
  return Number.isFinite(y) ? y : now.getFullYear();
}

/** 배열 토글 */
export function toggleValue(values: string[], value: string): string[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

/**
 * 관리자 목록 + 이미 골라 둔 값.
 * 관리자가 목록에서 내려도 사용자가 골라 둔 칩이 화면에서 사라지지 않게 한다 (웹과 같은 규칙).
 */
export function mergeOptions(managed: string[], selected: string[]): string[] {
  return [...managed, ...selected.filter((t) => !managed.includes(t))];
}
