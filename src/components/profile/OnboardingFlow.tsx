import { useState } from "react";
import { emailLocalPart } from "@/components/profile/accountRules";
import { EMPTY_AGREEMENT, toConsentRecord, type TermsAgreement } from "@/components/profile/terms";
import InterestStep from "@/components/signup/InterestStep";
import ProfileStep from "@/components/signup/ProfileStep";
import RegionStep from "@/components/signup/RegionStep";
import SignupComplete from "@/components/signup/SignupComplete";
import TermsStep from "@/components/signup/TermsStep";
import { defaultNickname } from "@/components/signup/signupRules";
import { updateMyProfile, type MeProfile } from "@/services/profile/profileApi";
import { useAuthStore } from "@/stores/authStore";
import { useCatalogStore } from "@/stores/catalogStore";
import { toast } from "@/stores/toastStore";

type Step = "terms" | "profile" | "interest" | "region" | "complete";

const STEP_NO: Record<Exclude<Step, "complete">, number> = { terms: 1, profile: 2, interest: 3, region: 4 };

type Props = {
  profile: MeProfile;
  /** 완료 화면에서 "내 주변 공간 둘러보기"를 누르면 */
  onDone: (next: MeProfile) => void;
  /** 첫 단계에서 뒤로 — 약관 동의 전이면 가입 취소(로그아웃), 아니면 이번에는 건너뛰기 */
  onCancel: () => void;
};

/**
 * 로그인 뒤 가입 마무리 (stitch_healingmedit_yoga_ux_design 시안 1/4 ~ 4/4 + 완료).
 * 약관(동의 기록이 없을 때만) → 프로필(사진·닉네임) → 관심사 → 활동 지역 → 환영.
 * 이메일 가입은 가입 화면에서 약관을 받으므로 2/4 부터 시작한다.
 */
export default function OnboardingFlow({ profile: initial, onDone, onCancel }: Props) {
  const [profile, setProfile] = useState(initial);
  const [step, setStep] = useState<Step>(initial.termsAgreed ? "profile" : "terms");
  const [agreed, setAgreed] = useState<TermsAgreement>(EMPTY_AGREEMENT);
  const [nickname, setNickname] = useState(
    defaultNickname(initial.displayName) || defaultNickname(emailLocalPart(initial.email || initial.username))
  );
  const [interests, setInterests] = useState<string[]>(initial.interests ?? []);
  const [regionIds, setRegionIds] = useState<string[]>(initial.regionIds ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const managedInterests = useCatalogStore((s) => s.interests);

  const firstStep: Step = initial.termsAgreed ? "profile" : "terms";

  const agreeTerms = async () => {
    setBusy(true);
    try {
      await useAuthStore.getState().saveConsents(toConsentRecord(agreed));
      setStep("profile");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "약관 동의를 저장하지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const next = await updateMyProfile({ displayName: nickname.trim(), regionIds, interests });
      setProfile(next);
      setStep("complete");
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const back = (to: Step) => () => (step === firstStep ? onCancel() : setStep(to));

  switch (step) {
    case "terms":
      return <TermsStep agreed={agreed} onChange={setAgreed} onBack={onCancel} onNext={() => void agreeTerms()} busy={busy} />;
    case "profile":
      return (
        <ProfileStep
          step={STEP_NO.profile}
          profile={profile}
          nickname={nickname}
          onNicknameChange={setNickname}
          onProfileChange={setProfile}
          onBack={back("terms")}
          onNext={() => setStep("interest")}
        />
      );
    case "interest":
      return (
        <InterestStep
          step={STEP_NO.interest}
          interests={managedInterests}
          selected={interests}
          onChange={setInterests}
          onBack={back("profile")}
          onSkip={() => setStep("region")}
          onNext={() => setStep("region")}
        />
      );
    case "region":
      return (
        <RegionStep
          step={STEP_NO.region}
          selected={regionIds}
          onChange={setRegionIds}
          onBack={back("interest")}
          onSkip={() => void save()}
          onDone={() => void save()}
          busy={busy}
          error={error}
        />
      );
    case "complete":
      return <SignupComplete profile={profile} onExplore={() => onDone(profile)} />;
  }
}
