import { useState } from "react";
import { StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import FormField from "@/components/profile/FormField";
import { trimInquiry, validateInquiry } from "@/components/profile/inquiryForm";
import { isSupabaseConfigured } from "@/lib/supabase";
import { submitInquiry } from "@/services/meditation/repositories/catalogRepository";
import { useAuthStore } from "@/stores/authStore";
import { colors, radii, shadow, spacing } from "@/theme";

/** 1:1 문의 (웹 InquiryPage). 로그인 상태면 userId 를 같이 남긴다. */
export default function InquiryScreen() {
  const sessionEmail = useAuthStore((s) => s.email);
  const userId = useAuthStore((s) => s.userId);
  const [email, setEmail] = useState(sessionEmail ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const handleSubmit = async () => {
    setMsg(null);
    if (!isSupabaseConfigured) {
      setMsg({ text: "지금은 전송할 수 없어요. 잠시 후 다시 시도해 주세요.", ok: false });
      return;
    }
    const input = { email, subject, body };
    const invalid = validateInquiry(input);
    if (invalid) {
      setMsg({ text: invalid, ok: false });
      return;
    }
    setBusy(true);
    try {
      await submitInquiry({ ...trimInquiry(input), userId });
      setSubject("");
      setBody("");
      setMsg({ text: "문의가 접수되었습니다. 빠르게 답변드릴게요.", ok: true });
    } catch {
      setMsg({ text: "전송에 실패했습니다. 잠시 후 다시 시도해 주세요.", ok: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["left", "right"]}>
      <View style={styles.root}>
        <AppText variant="body2" color={colors.text700}>
          궁금한 점을 남겨주시면 빠르게 답변드릴게요.
        </AppText>
        <View style={styles.card}>
          <View style={styles.hints}>
            <AppText variant="caption" color={colors.text700}>
              이메일: support@healingmeditation.kr
            </AppText>
            <AppText variant="caption" color={colors.text700}>
              운영시간: 평일 09:00 - 18:00
            </AppText>
          </View>
          <FormField
            label="회신 받을 이메일"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            placeholder="you@example.com"
          />
          <FormField label="제목" value={subject} onChangeText={setSubject} placeholder="문의 제목" autoCapitalize="sentences" />
          <FormField
            label="내용"
            value={body}
            onChangeText={setBody}
            placeholder="문의 내용을 자유롭게 적어 주세요."
            multiline
            minHeight={160}
            autoCapitalize="sentences"
          />
          <Button title={busy ? "전송 중…" : "문의 보내기"} size="lg" loading={busy} onPress={() => void handleSubmit()} />
          {msg ? (
            <AppText
              variant="body2"
              accessibilityRole="alert"
              color={msg.ok ? colors.success : colors.danger}
              style={styles.message}
            >
              {msg.text}
            </AppText>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg, paddingTop: spacing.md },
  card: { gap: spacing.lg, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.white, ...shadow.soft },
  hints: { gap: 4 },
  message: { textAlign: "center" },
});
