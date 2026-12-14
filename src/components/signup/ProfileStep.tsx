import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { NICKNAME_MAX, nicknameError, seededRandom, suggestNicknames } from "@/components/signup/signupRules";
import StepLayout, { SIGNUP } from "@/components/signup/StepLayout";
import AppText from "@/components/ui/AppText";
import { fetchNicknamePrefixes, isNicknameAvailable, uploadMyProfileImage, type MeProfile } from "@/services/profile/profileApi";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ERROR = "#BA1A1A";
const ERROR_TINT = "rgba(255,218,214,0.4)"; // 시안 bg-error-container/40
const OUTLINE = "#7D7483";

type ProviderBadge = { label: string; bg: string; fg: string; border?: string; icon: "kakao" | "naver" | "google" };

const PROVIDER_BADGE: Record<string, ProviderBadge> = {
  kakao: { label: "카카오 계정으로 연동됨", bg: "#FEE500", fg: "#381E1F", icon: "kakao" },
  "custom:naver": { label: "네이버 계정으로 연동됨", bg: "#03C75A", fg: colors.white, icon: "naver" },
  naver: { label: "네이버 계정으로 연동됨", bg: "#03C75A", fg: colors.white, icon: "naver" },
  google: { label: "구글 계정으로 연동됨", bg: colors.white, fg: "#1E1B1C", border: "#E9E0E1", icon: "google" },
};

type Check = "idle" | "checking" | "ok" | "taken" | "error";

type Props = {
  step: number;
  profile: MeProfile;
  nickname: string;
  onNicknameChange: (v: string) => void;
  onProfileChange: (next: MeProfile) => void;
  onBack?: () => void;
  onNext: () => void;
};

/** 가입 2/4 — 프로필 사진(선택) · 활동 닉네임 (중복 확인 · 추천 닉네임) (시안 stitch …/2) */
export default function ProfileStep({ step, profile, nickname, onNicknameChange, onProfileChange, onBack, onNext }: Props) {
  const accent = useAccent();
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  /** 마지막으로 서버에 확인한 닉네임과 결과 — 지금 입력과 다르면 "확인 중" */
  const [result, setResult] = useState<{ name: string; state: "ok" | "taken" | "error" } | null>(null);
  // "다른 추천"을 누를 때마다 바뀌는 시드 (처음 값도 무작위)
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [prefixes, setPrefixes] = useState<string[]>([]);

  const value = nickname.trim();
  const formatError = value ? nicknameError(value) : null;
  const provider = profile.authProvider ? PROVIDER_BADGE[profile.authProvider] : undefined;
  const check: Check = !value || formatError ? "idle" : result?.name === value ? result.state : "checking";
  // 추천은 "받아온 이름"(소셜 이름 → 저장된 이름) 앞에 DB 수식어를 붙인다. 지금 입력값이 바뀌어도 흔들리지 않게 한다
  const sourceName = profile.socialName || profile.displayName || "";
  const suggestions = useMemo(
    () => suggestNicknames(sourceName, prefixes, seededRandom(seed)).filter((n) => n !== value),
    [sourceName, prefixes, seed, value]
  );

  useEffect(() => {
    let active = true;
    fetchNicknamePrefixes()
      .then((list) => active && setPrefixes(list))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // 형식이 맞으면 입력을 멈춘 뒤 중복 확인
  useEffect(() => {
    if (!value || formatError) return;
    let active = true;
    const t = setTimeout(() => {
      isNicknameAvailable(value)
        .then((ok) => active && setResult({ name: value, state: ok ? "ok" : "taken" }))
        .catch(() => active && setResult({ name: value, state: "error" }));
    }, 400);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [value, formatError]);

  const message = !value
    ? null
    : formatError
      ? formatError
      : check === "taken"
        ? "이미 사용 중인 닉네임이에요."
        : check === "error"
          ? "닉네임을 확인하지 못했어요. 잠시 후 다시 시도해 주세요."
          : null;
  const invalid = !!message;
  const canContinue = !!value && !formatError && check === "ok";

  const pickPhoto = async () => {
    setPhotoError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) {
      setPhotoError("사진을 읽지 못했어요. 다른 사진을 골라 주세요.");
      return;
    }
    if ((asset.fileSize ?? 0) > MAX_IMAGE_BYTES) {
      setPhotoError("사진은 5MB 이하로 선택해 주세요.");
      return;
    }
    setUploading(true);
    try {
      onProfileChange(await uploadMyProfileImage({ base64: asset.base64, mimeType: asset.mimeType ?? "image/jpeg" }));
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : "사진을 올리지 못했어요.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <StepLayout
      step={step}
      onBack={onBack}
      progressColor={accent.vivid}
      counterColor={SIGNUP.inkSoft}
      title="프로필을 확인해 주세요"
      subtitle="언제든 마이페이지에서 자유롭게 변경할 수 있어요."
      cta={{ title: "이대로 계속하기", onPress: onNext, disabled: !canContinue, tone: "deep" }}
    >
      <View style={styles.avatarBlock}>
        <Pressable accessibilityRole="button" accessibilityLabel="프로필 사진 수정" onPress={() => void pickPhoto()} disabled={uploading}>
          <View style={styles.avatarRing}>
            <View style={[styles.avatar, { backgroundColor: accent.p50 }]}>
              {profile.profileImageUrl ? (
                <Image source={{ uri: profile.profileImageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke={accent.p300} strokeWidth={1.6} strokeLinecap="round">
                  <Circle cx={12} cy={8} r={3.6} />
                  <Path d="M5 20c0-3.3 3.1-5.6 7-5.6s7 2.3 7 5.6" />
                </Svg>
              )}
              {uploading ? (
                <View style={styles.avatarLoading}>
                  <ActivityIndicator color={colors.white} />
                </View>
              ) : null}
            </View>
          </View>
          <View style={[styles.cameraBadge, { backgroundColor: accent.vivid }]}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={2}>
              <Path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
              <Circle cx={12} cy={13} r={3.2} />
            </Svg>
          </View>
        </Pressable>
        {photoError ? (
          <AppText style={styles.small} color={ERROR}>
            {photoError}
          </AppText>
        ) : null}
        {provider ? <ProviderPill badge={provider} /> : null}
      </View>

      <View style={styles.field}>
        <View style={styles.fieldHead}>
          <AppText style={styles.fieldLabel} color={SIGNUP.ink}>
            활동 닉네임
          </AppText>
          <AppText style={styles.counter} color={invalid ? ERROR : accent.vivid}>
            {value.length}/{NICKNAME_MAX}자
          </AppText>
        </View>

        <View style={[styles.inputTint, { backgroundColor: invalid ? ERROR_TINT : canContinue ? `${accent.tint}80` : "transparent" /* 시안 bg-secondary-fixed/50 */ }]}>
          <View style={[styles.inputBox, !invalid && !canContinue && styles.inputBoxIdle]}>
            <TextInput
              value={nickname}
              onChangeText={(v) => onNicknameChange(v.replace(/\s/g, ""))}
              placeholder="닉네임을 입력해 주세요"
              placeholderTextColor={OUTLINE}
              accessibilityLabel="활동 닉네임"
              maxLength={NICKNAME_MAX}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={() => canContinue && onNext()}
              style={styles.input}
            />
            {check === "checking" ? <ActivityIndicator size="small" color={accent.vivid} /> : null}
            {invalid ? (
              <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityLabel="오류">
                <Circle cx={12} cy={12} r={10} fill={ERROR} />
                <Path d="M12 7v6" stroke={colors.white} strokeWidth={2.2} strokeLinecap="round" />
                <Circle cx={12} cy={16.6} r={1.2} fill={colors.white} />
              </Svg>
            ) : canContinue ? (
              <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityLabel="사용 가능">
                <Circle cx={12} cy={12} r={10} fill={accent.vivid} />
                <Path d="M7.5 12.5l3 3 6-6.5" stroke={colors.white} strokeWidth={2.2} fill="none" strokeLinecap="round" />
              </Svg>
            ) : null}
          </View>
        </View>

        {message ? (
          <View style={styles.messageRow}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={ERROR} strokeWidth={2}>
              <Circle cx={12} cy={12} r={9} />
              <Path d="M12 11v5M12 8h.01" strokeLinecap="round" />
            </Svg>
            <AppText style={styles.message} color={ERROR}>
              {message}
            </AppText>
          </View>
        ) : canContinue ? (
          <AppText style={[styles.message, styles.okMessage]} color={accent.vivid}>
            사용할 수 있는 닉네임이에요.
          </AppText>
        ) : null}

        {suggestions.length ? (
          <View style={styles.suggestBox}>
            <View style={styles.suggestHead}>
              <View style={styles.suggestTitle}>
                <Svg width={18} height={18} viewBox="0 0 24 24">
                  <Path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8z" fill={accent.vivid} />
                  <Path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z" fill={accent.vivid} />
                </Svg>
                <AppText style={styles.suggestLabel} color={SIGNUP.ink}>
                  추천 닉네임:
                </AppText>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="다른 추천" hitSlop={8} onPress={() => setSeed((v) => v + 1)} style={styles.refresh}>
                <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={accent.vivid} strokeWidth={2.4} strokeLinecap="round">
                  <Path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" />
                </Svg>
                <AppText style={styles.refreshLabel} color={accent.vivid}>
                  다른 추천
                </AppText>
              </Pressable>
            </View>
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  accessibilityRole="button"
                  accessibilityLabel={`${s} 사용하기`}
                  onPress={() => onNicknameChange(s)}
                  style={({ pressed }) => [styles.chip, pressed && { transform: [{ scale: 0.95 }] }]}
                >
                  <AppText style={styles.chipLabel} color={accent.vivid}>
                    + {s}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <AppText style={styles.guide} color={OUTLINE}>
          한글, 영문, 숫자 2~{NICKNAME_MAX}자 입력 가능
        </AppText>
      </View>
    </StepLayout>
  );
}

function ProviderPill({ badge }: { badge: ProviderBadge }) {
  return (
    <View style={[styles.providerPill, { backgroundColor: badge.bg }, badge.border ? { borderWidth: 1, borderColor: badge.border } : null]}>
      {badge.icon === "kakao" ? (
        <Svg width={14} height={14} viewBox="0 0 24 24">
          <Path
            d="M12 3C6.477 3 2 6.477 2 10.767c0 2.76 1.83 5.176 4.606 6.505l-1.173 4.295c-.105.385.334.686.666.455l5.132-3.41c.253.024.509.037.769.037 5.523 0 10-3.477 10-7.767C22 6.477 17.523 3 12 3z"
            fill={badge.fg}
          />
        </Svg>
      ) : badge.icon === "naver" ? (
        <Svg width={11} height={11} viewBox="0 0 24 24">
          <Path d="M16.27 12.84 7.46 0H0v24h7.73V11.16L16.54 24H24V0h-7.73z" fill={badge.fg} />
        </Svg>
      ) : (
        <Svg width={13} height={13} viewBox="0 0 24 24">
          <Path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
          <Path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z" />
          <Path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 12s.7 2.3 1.9 4.7l3.7-1.9z" />
          <Path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z" />
        </Svg>
      )}
      <AppText style={styles.providerLabel} color={badge.fg}>
        {badge.label}
      </AppText>
    </View>
  );
}

const AVATAR = 112;

const styles = StyleSheet.create({
  avatarBlock: { alignItems: "center", gap: 14 },
  avatarRing: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    padding: 4,
    backgroundColor: "#F5ECED",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  avatar: {
    flex: 1,
    borderRadius: AVATAR / 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLoading: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center" },
  cameraBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  providerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  providerLabel: { fontSize: 12, fontWeight: "600" },
  field: { gap: 12 },
  fieldHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  fieldLabel: { fontSize: 14, fontWeight: "600" },
  counter: { fontSize: 12, fontWeight: "500" },
  inputTint: { borderRadius: 16, padding: 2 },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  inputBoxIdle: { borderWidth: 1, borderColor: SIGNUP.divider },
  input: { flex: 1, fontSize: 18, fontWeight: "600", color: SIGNUP.ink, paddingVertical: 0 },
  messageRow: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 4 },
  message: { fontSize: 12, fontWeight: "500" },
  okMessage: { paddingHorizontal: 4 },
  suggestBox: { marginTop: 4, padding: 16, borderRadius: 24, backgroundColor: SIGNUP.field, gap: 12 },
  suggestHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  suggestTitle: { flexDirection: "row", alignItems: "center", gap: 6 },
  suggestLabel: { fontSize: 12, fontWeight: "700" },
  refresh: { flexDirection: "row", alignItems: "center", gap: 4 },
  refreshLabel: { fontSize: 12, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.white,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  chipLabel: { fontSize: 12, fontWeight: "500" },
  guide: { fontSize: 11, fontWeight: "700", paddingHorizontal: 4, paddingTop: 4 },
  small: { fontSize: 12, fontWeight: "400" },
});
