/**
 * 1:1 문의 입력 검사 (웹 InquiryPage 와 같은 문구).
 */
export type InquiryInput = { email: string; subject: string; body: string };

/** 문제 없으면 null, 아니면 안내 문구 */
export function validateInquiry(input: InquiryInput): string | null {
  if (!input.email.trim() || !input.subject.trim() || !input.body.trim()) {
    return "이메일, 제목, 내용을 모두 입력해 주세요.";
  }
  return null;
}

export function trimInquiry(input: InquiryInput): InquiryInput {
  return { email: input.email.trim(), subject: input.subject.trim(), body: input.body.trim() };
}
