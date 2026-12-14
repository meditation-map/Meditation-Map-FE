import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import AppText from "@/components/ui/AppText";
import {
  addRow,
  CREDENTIAL_DETAIL_MAX,
  CREDENTIAL_MAX_ROWS,
  CREDENTIAL_TITLE_MAX,
  encodeCredentials,
  initialRows,
  patchRow,
  removeRow,
  type CredentialRow,
} from "@/components/profile/credentialRows";
import { colors, radii, spacing, typography } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  /** 처음 값. 편집하는 동안에는 다시 읽지 않는다 (부모가 key 로 다시 만들면 새로 읽는다) */
  initialValue: string[];
  onChange: (next: string[]) => void;
  titlePlaceholder: string;
  detailPlaceholder: string;
  addLabel: string;
};

/**
 * 이력 항목 입력기 (웹 CredentialListField 대응). 항목 하나가 제목 + 내용 한 쌍이다.
 * 편집 중에는 이 컴포넌트가 가진 행 상태만 쓴다 — 매 글자마다 합쳤다 나누면 공백이 지워지고
 * 조합 중인 한글이 흩어지기 때문 (웹과 같은 이유).
 */
export default function CredentialListField({ initialValue, onChange, titlePlaceholder, detailPlaceholder, addLabel }: Props) {
  const accent = useAccent();
  const [rows, setRows] = useState<CredentialRow[]>(() => initialRows(initialValue));

  const commit = (next: CredentialRow[]) => {
    setRows(next);
    onChange(encodeCredentials(next));
  };

  return (
    <View style={styles.wrap}>
      {rows.map((row, index) => (
        <View key={index} style={[styles.row, { borderColor: accent.p100 }]}>
          <View style={styles.inputs}>
            <TextInput
              value={row.title}
              maxLength={CREDENTIAL_TITLE_MAX}
              placeholder={titlePlaceholder}
              placeholderTextColor={colors.mutedMauve}
              accessibilityLabel={`${index + 1}번째 항목 제목`}
              onChangeText={(t) => commit(patchRow(rows, index, "title", t))}
              style={styles.input}
            />
            <TextInput
              value={row.detail}
              maxLength={CREDENTIAL_DETAIL_MAX}
              placeholder={detailPlaceholder}
              placeholderTextColor={colors.mutedMauve}
              accessibilityLabel={`${index + 1}번째 항목 내용`}
              onChangeText={(t) => commit(patchRow(rows, index, "detail", t))}
              style={styles.input}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${index + 1}번째 항목 삭제`}
            hitSlop={6}
            onPress={() => commit(removeRow(rows, index))}
            style={({ pressed }) => [styles.remove, { borderColor: accent.p100 }, pressed && { opacity: 0.6 }]}
          >
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text700} strokeWidth={2} strokeLinecap="round">
              <Path d="M6 6l12 12M18 6 6 18" />
            </Svg>
          </Pressable>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: rows.length >= CREDENTIAL_MAX_ROWS }}
        disabled={rows.length >= CREDENTIAL_MAX_ROWS}
        onPress={() => setRows(addRow(rows))}
        style={({ pressed }) => [
          styles.add,
          { borderColor: accent.p200 },
          rows.length >= CREDENTIAL_MAX_ROWS && { opacity: 0.5 },
          pressed && { borderColor: accent.p600 },
        ]}
      >
        <AppText variant="body2" color={colors.text700}>
          {addLabel} +
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  inputs: { flex: 1, gap: 6 },
  input: {
    ...typography.body2,
    color: colors.text900,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: colors.warmCream,
  },
  remove: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  add: {
    alignItems: "center",
    paddingVertical: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: radii.md,
  },
});
