import { Pressable, StyleSheet, TextInput, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Chip from "@/components/ui/Chip";
import type { Category, MeditationFilters, SortBy } from "@/services/meditation/types";
import { colors, radii, typography } from "@/theme";

export const FILTER_CATEGORIES: { label: string; value: Category }[] = [
  { label: "전체", value: "all" },
  { label: "템플스테이", value: "템플스테이" },
  { label: "명상센터", value: "명상센터" },
  { label: "프리랜서(공간없음)", value: "프리랜서(공간없음)" },
  { label: "힐링명상", value: "힐링명상" },
  { label: "기타", value: "기타" },
];

/** 웹은 <select> 였지만 선택지가 둘뿐이라 칩으로 고른다 */
export const SORT_OPTIONS: { label: string; value: SortBy }[] = [
  { label: "추천순", value: "recommend" },
  { label: "이름순", value: "name" },
];

export interface FilterPanelProps {
  filters: MeditationFilters;
  availableTags: string[];
  onChangeKeyword: (keyword: string) => void;
  onChangeCategory: (value: Category) => void;
  onToggleTag: (tag: string) => void;
  onChangeSortBy: (value: SortBy) => void;
  onReset: () => void;
}

/** 검색어·카테고리·해시태그·정렬 필터 (웹 FilterPanel 대응) */
export default function FilterPanel({
  filters,
  availableTags,
  onChangeKeyword,
  onChangeCategory,
  onToggleTag,
  onChangeSortBy,
  onReset,
}: FilterPanelProps) {
  return (
    <View style={styles.panel}>
      <View style={styles.section}>
        <AppText variant="body1" style={styles.label}>
          검색
        </AppText>
        <TextInput
          style={styles.input}
          value={filters.keyword}
          onChangeText={onChangeKeyword}
          placeholder="이름, 주소, 기관명, 태그, 소개글…"
          placeholderTextColor={colors.text700}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="검색어"
        />
        <AppText variant="caption" color={colors.text700}>
          띄어쓰기로 여러 단어를 넣으면 모두 포함되는 장소만 보여요.
        </AppText>
      </View>

      <View style={styles.section}>
        <AppText variant="body1" style={styles.label}>
          카테고리
        </AppText>
        <View style={styles.chips}>
          {FILTER_CATEGORIES.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              selected={filters.category === c.value}
              onPress={() => onChangeCategory(c.value)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <AppText variant="body1" style={styles.label}>
          해시태그
        </AppText>
        <View style={styles.chips}>
          {availableTags.map((tag) => (
            <Chip key={tag} label={`#${tag}`} selected={filters.tags.includes(tag)} onPress={() => onToggleTag(tag)} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <AppText variant="body1" style={styles.label}>
          정렬
        </AppText>
        <View style={styles.chips}>
          {SORT_OPTIONS.map((o) => (
            <Chip
              key={o.value}
              label={o.label}
              selected={filters.sortBy === o.value}
              onPress={() => onChangeSortBy(o.value)}
            />
          ))}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onReset}
        style={({ pressed }) => [styles.reset, pressed && { opacity: 0.8 }]}
      >
        <AppText variant="body2">필터 초기화</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 16 },
  section: { gap: 8 },
  label: { fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: colors.border200,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    color: colors.text900,
    fontSize: typography.body2.fontSize,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reset: {
    marginTop: 8,
    backgroundColor: colors.bg100,
    paddingVertical: 12,
    borderRadius: radii.md,
    alignItems: "center",
  },
});
