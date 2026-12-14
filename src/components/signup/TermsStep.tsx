import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import {
  TERMS_DETAIL_TEXT,
  TERMS_ROWS,
  allTermsAgreed,
  requiredTermsAgreed,
  toggleAllTerms,
  type TermsAgreement,
  type TermsDetailId,
} from "@/components/profile/terms";
import StepLayout, { SIGNUP } from "@/components/signup/StepLayout";
import AppText from "@/components/ui/AppText";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  agreed: TermsAgreement;
  onChange: (next: TermsAgreement) => void;
  onBack?: () => void;
  onNext: () => void;
  busy?: boolean;
};

/** 가입 1/4 — 약관 동의 (시안 1_1_4) */
export default function TermsStep({ agreed, onChange, onBack, onNext, busy }: Props) {
  const accent = useAccent();
  const [detail, setDetail] = useState<TermsDetailId | null>(null);
  const all = allTermsAgreed(agreed);

  return (
    <StepLayout
      step={1}
      onBack={onBack}
      title="약관에 동의해 주세요"
      subtitle="원활한 공간 탐색과 맞춤 추천을 위해 동의가 필요해요."
      cta={{ title: "동의하고 계속", onPress: onNext, disabled: !requiredTermsAgreed(agreed), loading: busy }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: all }}
        accessibilityLabel="전체 동의하기, 필수 및 선택 약관에 일괄 동의합니다"
        onPress={() => onChange(toggleAllTerms(agreed))}
        style={({ pressed }) => [styles.allCard, all && { borderColor: accent.p200, backgroundColor: accent.p50 }, pressed && { opacity: 0.9 }]}
      >
        <View style={styles.flex}>
          <AppText style={styles.allTitle} color={SIGNUP.ink}>
            전체 동의하기
          </AppText>
          <AppText style={styles.allDesc} color={SIGNUP.inkSoft}>
            필수 및 선택 약관에 일괄 동의합니다
          </AppText>
        </View>
        <CheckCircle checked={all} size={28} />
      </Pressable>

      <View style={styles.divider} />

      <View style={styles.rows}>
        {TERMS_ROWS.map((row) => (
          <View key={row.id} style={styles.row}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed[row.id] }}
              accessibilityLabel={`${row.required ? "필수" : "선택"} ${row.label}`}
              onPress={() => onChange({ ...agreed, [row.id]: !agreed[row.id] })}
              style={styles.rowMain}
              hitSlop={{ top: 8, bottom: 8 }}
            >
              <CheckCircle checked={agreed[row.id]} size={24} />
              <AppText style={styles.rowLabel} color={SIGNUP.ink} numberOfLines={1}>
                <AppText style={[styles.rowLabel, row.required && styles.required]} color={row.required ? accent.p600 : SIGNUP.inkSoft}>
                  {row.required ? "[필수]" : "[선택]"}
                </AppText>{" "}
                {row.label}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${row.label} 보기`}
              hitSlop={10}
              onPress={() => setDetail(row.id)}
              style={styles.view}
            >
              <AppText style={styles.viewLabel} color={SIGNUP.inkSoft}>
                보기
              </AppText>
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill={SIGNUP.inkSoft} />
              </Svg>
            </Pressable>
          </View>
        ))}
      </View>

      <Modal visible={detail !== null} transparent animationType="fade" onRequestClose={() => setDetail(null)}>
        <Pressable style={styles.overlay} onPress={() => setDetail(null)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            {detail ? (
              <>
                <AppText variant="title">{TERMS_DETAIL_TEXT[detail].title}</AppText>
                <ScrollView style={styles.modalBody}>
                  <AppText variant="body2" color={colors.text700}>
                    {TERMS_DETAIL_TEXT[detail].body}
                  </AppText>
                </ScrollView>
                <Pressable accessibilityRole="button" onPress={() => setDetail(null)} style={[styles.modalBtn, { backgroundColor: accent.p600 }]}>
                  <AppText style={styles.modalBtnLabel} color={colors.white}>
                    확인
                  </AppText>
                </Pressable>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </StepLayout>
  );
}

function CheckCircle({ checked, size }: { checked: boolean; size: number }) {
  const accent = useAccent();
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size / 2 },
        checked ? [styles.checkOn, { backgroundColor: accent.p600 }] : styles.checkOff,
      ]}
    >
      {checked ? (
        <Svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={3}>
          <Path d="M5 12l5 5L20 7" />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  allCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: SIGNUP.field,
    borderWidth: 1,
    borderColor: SIGNUP.divider,
  },
  allTitle: { fontSize: 16, fontWeight: "700" },
  allDesc: { fontSize: 12, fontWeight: "400", marginTop: 4 },
  divider: { height: 1, backgroundColor: SIGNUP.divider },
  rows: { gap: 4 },
  row: { flexDirection: "row", alignItems: "center", minHeight: 52 },
  rowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 4 },
  rowLabel: { flexShrink: 1, fontSize: 15, fontWeight: "500" },
  required: { fontWeight: "700" },
  view: { flexDirection: "row", alignItems: "center", gap: 2, paddingLeft: 8 },
  viewLabel: { fontSize: 13, fontWeight: "500" },
  checkOff: { borderWidth: 1.5, borderColor: SIGNUP.outline, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  checkOn: { alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", padding: 24 },
  modalCard: { backgroundColor: colors.white, borderRadius: 20, padding: 24, gap: 16, maxHeight: "80%" },
  modalBody: { flexGrow: 0 },
  modalBtn: { height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  modalBtnLabel: { fontSize: 15, fontWeight: "700" },
});
