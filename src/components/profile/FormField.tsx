import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import AppText from "@/components/ui/AppText";
import { colors, radii, typography } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = Omit<TextInputProps, "style"> & {
  label?: string;
  /** 입력칸 아래 안내 */
  hint?: string;
  /** 빨간 안내 + 테두리 */
  error?: string | null;
  /** 비밀번호 칸 — 보기/숨기기 버튼을 붙인다 */
  password?: boolean;
  multiline?: boolean;
  minHeight?: number;
};

/** 앱 공통 입력칸 (웹 Input/PasswordInputWrap 대응) */
export default function FormField({ label, hint, error, password, multiline, minHeight, ...rest }: Props) {
  const accent = useAccent();
  const [shown, setShown] = useState(false);
  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="body2" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View style={styles.inputRow}>
        <TextInput
          placeholderTextColor={colors.mutedMauve}
          secureTextEntry={password && !shown}
          autoCapitalize="none"
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          accessibilityLabel={label ?? rest.placeholder}
          {...rest}
          style={[
            styles.input,
            { borderColor: accent.p200 },
            password && styles.inputWithToggle,
            multiline && { minHeight: minHeight ?? 120, paddingTop: 12 },
            !!error && styles.inputError,
            rest.editable === false && [styles.disabled, { backgroundColor: accent.p50 }],
          ]}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? "비밀번호 숨기기" : "비밀번호 보기"}
            accessibilityState={{ selected: shown }}
            onPress={() => setShown((v) => !v)}
            hitSlop={8}
            style={styles.toggle}
          >
            <AppText variant="caption" color={accent.p600}>
              {shown ? "숨기기" : "보기"}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.text700}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontWeight: "700" },
  inputRow: { justifyContent: "center" },
  input: {
    ...typography.body1,
    color: colors.text900,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  inputWithToggle: { paddingRight: 64 },
  inputError: { borderColor: colors.danger },
  disabled: { color: colors.text700 },
  toggle: { position: "absolute", right: 12, paddingVertical: 6, paddingHorizontal: 4 },
});
