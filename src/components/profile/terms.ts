/** 가입 약관 자세히 보기 문구 (서비스·개인정보·마케팅은 웹 ProfilePage TERMS_DETAIL_TEXT 그대로) */
export type TermsDetailId = "service" | "privacy" | "location" | "age14" | "marketing";

export const TERMS_DETAIL_TEXT: Record<TermsDetailId, { title: string; body: string }> = {
  service: {
    title: "서비스 이용약관",
    body: `제1조 (목적)\n본 약관은 bium 서비스의 이용 조건 및 절차, 회사와 회원 간 권리·의무를 규정합니다.\n\n제2조 (정의)\n“서비스”란 회사가 제공하는 bium 및 관련 기능을 말합니다.\n\n제3조 (약관의 게시)\n회사는 앱 내 설정 화면에 본 약관을 게시합니다.\n\n※ 실제 서비스 오픈 전 법무 검토 후 최종 약관 전문을 연결해 주세요.`,
  },
  privacy: {
    title: "개인정보 수집 및 이용",
    body: `1. 수집 항목\n소셜 계정 식별자, 이메일(공급자가 제공한 경우), 닉네임, 프로필 사진(선택), 관심사·활동 지역, 서비스 이용 기록 등\n\n2. 이용 목적\n회원 관리, 서비스 제공 및 개선, 고객 문의 대응\n\n3. 보유 기간\n회원 탈퇴 후 지체 없이 파기(관련 법령에 따른 예외는 해당 기간 동안 보관)\n\n※ 최종 내용은 개인정보처리방침 전문을 통해 안내합니다.`,
  },
  location: {
    title: "위치기반서비스 이용약관",
    body: `1. 목적\n내 주변 명상 공간 찾기, 활동 지역 자동 설정 등 위치를 이용한 기능을 제공합니다.\n\n2. 이용 방법\n위치 정보는 기능을 쓰는 순간에만 기기에서 확인하며, 시·도 단위로 바꿔 활동 지역에 저장합니다. 정확한 좌표는 서버에 저장하지 않습니다.\n\n3. 거부 권리\n기기 설정에서 위치 권한을 언제든 끌 수 있으며, 이 경우 지역을 직접 선택해 이용할 수 있습니다.\n\n※ 실제 서비스 오픈 전 법무 검토 후 최종 약관 전문을 연결해 주세요.`,
  },
  age14: {
    title: "만 14세 이상 확인",
    body: `bium는 만 14세 이상만 가입할 수 있습니다.\n\n만 14세 미만 아동의 개인정보를 수집하려면 법정대리인의 동의가 필요하므로, 만 14세 미만은 가입이 제한됩니다.`,
  },
  marketing: {
    title: "혜택 및 이벤트 알림 수신",
    body: `이벤트·혜택·신규 기능 등의 안내를 이메일·앱 알림 등으로 받아보실 수 있습니다.\n\n본 항목은 선택 사항이며, 동의하지 않아도 서비스 가입 및 이용에 제한이 없습니다.\n\n수신 방법·빈도·철회 절차 등은 추후 설정에서 변경하실 수 있습니다.`,
  },
};

/** 가입 1단계 약관 목록 (시안 1/4 순서) */
export const TERMS_ROWS: { id: TermsDetailId; required: boolean; label: string }[] = [
  { id: "service", required: true, label: "서비스 이용약관" },
  { id: "privacy", required: true, label: "개인정보 수집 및 이용 동의" },
  { id: "location", required: true, label: "위치기반서비스 이용약관" },
  { id: "age14", required: true, label: "만 14세 이상 확인" },
  { id: "marketing", required: false, label: "혜택 및 이벤트 알림 수신 동의" },
];

export type TermsAgreement = Record<TermsDetailId, boolean>;

export const EMPTY_AGREEMENT: TermsAgreement = { service: false, privacy: false, location: false, age14: false, marketing: false };

export function requiredTermsAgreed(a: TermsAgreement): boolean {
  return TERMS_ROWS.every((row) => !row.required || a[row.id]);
}

export function allTermsAgreed(a: TermsAgreement): boolean {
  return TERMS_ROWS.every((row) => a[row.id]);
}

/** 전체 동의 토글 — 모두 켜져 있으면 모두 끄고, 아니면 모두 켠다 */
export function toggleAllTerms(a: TermsAgreement): TermsAgreement {
  const next = !allTermsAgreed(a);
  return { service: next, privacy: next, location: next, age14: next, marketing: next };
}

/**
 * Supabase user_metadata.consents 에 남기는 동의 기록.
 * 프로필 테이블을 바꾸지 않고 auth 사용자 메타데이터에 둔다 (가입 시 signUp options.data, 소셜은 updateUser).
 */
export type ConsentRecord = {
  service: true;
  privacy: true;
  location: true;
  age14: true;
  marketing: boolean;
  agreedAt: string;
};

export function toConsentRecord(a: TermsAgreement, now: Date = new Date()): ConsentRecord {
  if (!requiredTermsAgreed(a)) throw new Error("필수 약관에 동의해 주세요.");
  return { service: true, privacy: true, location: true, age14: true, marketing: a.marketing, agreedAt: now.toISOString() };
}

/** 메타데이터에 필수 동의 기록이 있는지 */
export function hasConsentRecord(meta: unknown): boolean {
  if (!meta || typeof meta !== "object") return false;
  const c = (meta as { consents?: Partial<ConsentRecord> }).consents;
  return !!c && c.service === true && c.privacy === true && c.location === true && c.age14 === true && typeof c.agreedAt === "string";
}
