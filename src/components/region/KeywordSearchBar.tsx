import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { CloseIcon, SearchIcon } from "@/components/region/icons";
import { colors, radii, typography } from "@/theme";
import { useAccent } from "@/theme/accent";

export interface KeywordSearchBarProps {
  value: string;
  onChange: (keyword: string) => void;
  placeholder: string;
  /** 메인 홈용: 좁았다가 포커스(또는 입력)하면 넓어짐 */
  layout?: "main" | "region";
  accessibilityLabel?: string;
}

/** 키워드 검색창 (웹 KeywordSearchBar 대응). 입력할 때마다 바로 거른다 — 제출 버튼 없음 */
export default function KeywordSearchBar({
  value,
  onChange,
  placeholder,
  layout = "region",
  accessibilityLabel,
}: KeywordSearchBarProps) {
  const [focused, setFocused] = useState(false);
  const accent = useAccent();
  const wide = layout === "region" || focused || value.length > 0;
  return (
    <View
      style={[
        styles.bar,
        layout === "main" ? styles.main : styles.region,
        { width: wide ? "100%" : "75%" },
        focused && styles.focused,
        { borderColor: focused ? accent.p400 : accent.p200, shadowColor: accent.p600 },
      ]}
    >
      <SearchIcon />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.text700}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="never"
        accessibilityLabel={accessibilityLabel ?? "검색어"}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="검색어 삭제"
          hitSlop={8}
          onPress={() => onChange("")}
          style={({ pressed }) => [styles.clear, pressed && { backgroundColor: accent.p50 }]}
        >
          <CloseIcon />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingLeft: 16,
    paddingRight: 8,
    minHeight: 48,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  main: { marginBottom: 20 },
  region: { marginBottom: 16 },
  focused: { shadowOpacity: 0.12 },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    color: colors.text900,
    fontSize: typography.body1.fontSize,
  },
  clear: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
