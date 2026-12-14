import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View, type TextInputInstance } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useCurrentRegion } from "@/components/profile/useCurrentRegion";
import { MAX_REGIONS, toggleRegion } from "@/components/signup/signupRules";
import StepLayout, { SIGNUP } from "@/components/signup/StepLayout";
import AppText from "@/components/ui/AppText";
import { KOREA_REGIONS, regionNameById } from "@/data/koreaRegions";
import { toast } from "@/stores/toastStore";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  step: number;
  selected: string[];
  onChange: (next: string[]) => void;
  onBack?: () => void;
  onSkip: () => void;
  onDone: () => void;
  busy?: boolean;
  error?: string | null;
};

/**
 * 가입 4/4 — 활동 지역 (시안 3).
 * 시안은 동·읍·면 검색과 구 지도였지만, 장소 데이터가 시·도 단위라 시·도 검색과 목록으로 고른다.
 */
export default function RegionStep({ step, selected, onChange, onBack, onSkip, onDone, busy, error }: Props) {
  const accent = useAccent();
  const [query, setQuery] = useState("");
  const inputRef = useRef<TextInputInstance>(null);

  const add = (id: string) => {
    const r = toggleRegion(selected, id);
    if (r.full) toast.info(`활동 지역은 최대 ${MAX_REGIONS}곳까지 고를 수 있어요.`);
    else onChange(r.selected);
  };

  const geo = useCurrentRegion((id) => {
    if (!selected.includes(id)) add(id);
  });

  const q = query.trim();
  const list = q ? KOREA_REGIONS.filter((r) => r.name.includes(q)) : KOREA_REGIONS;

  return (
    <StepLayout
      step={step}
      onBack={onBack}
      right={{ label: "건너뛰기", onPress: onSkip }}
      title="활동 지역을 설정해 주세요"
      subtitle={`시·도를 검색하거나 목록에서 고를 수 있어요. (최대 ${MAX_REGIONS}곳)`}
      cta={{ title: "완료", onPress: onDone, loading: busy }}
    >
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={SIGNUP.inkSoft} strokeWidth={2} strokeLinecap="round">
            <Circle cx={11} cy={11} r={6.5} />
            <Path d="M20 20l-4-4" />
          </Svg>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="시·도 이름으로 검색 (예: 서울)"
            placeholderTextColor={SIGNUP.outline}
            accessibilityLabel="지역 검색"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="검색어 지우기" hitSlop={10} onPress={() => setQuery("")}>
              <Svg width={18} height={18} viewBox="0 0 24 24">
                <Path
                  d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"
                  fill={SIGNUP.outline}
                />
              </Svg>
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="현재 위치로 지역 추가"
          onPress={() => void geo.locate()}
          disabled={geo.loading}
          style={({ pressed }) => [styles.locate, { backgroundColor: accent.p50, borderColor: accent.p100 }, pressed && { opacity: 0.85 }]}
        >
          {geo.loading ? (
            <ActivityIndicator color={accent.p600} size="small" />
          ) : (
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={accent.p600} strokeWidth={2} strokeLinecap="round">
              <Circle cx={12} cy={12} r={4} />
              <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </Svg>
          )}
          <AppText style={styles.locateLabel} color={accent.p600}>
            내 위치
          </AppText>
        </Pressable>
      </View>
      {geo.message ? (
        <AppText style={styles.small} color={geo.message.error ? colors.danger : accent.vivid}>
          {geo.message.text}
        </AppText>
      ) : null}

      <View style={[styles.section, styles.selectedCard]}>
        <View style={styles.sectionHead}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.bullet, { backgroundColor: accent.vivid }]} />
            <AppText style={styles.sectionTitle} color={SIGNUP.ink}>
              선택한 지역
            </AppText>
            <AppText style={styles.sectionCount} color={accent.vivid}>
              ({selected.length}/{MAX_REGIONS})
            </AppText>
          </View>
        </View>
        <AppText style={styles.small} color={SIGNUP.inkSoft}>
          첫 번째 지역이 홈 추천 기준으로 설정돼요
        </AppText>
        <View style={styles.selectedRow}>
          {selected.map((id, i) => (
            <View key={id} style={[styles.selectedChip, i === 0 ? { backgroundColor: accent.vivid } : [styles.selectedChipSub, { borderColor: accent.tint }]]}>
              {i === 0 ? (
                <View style={styles.mainBadge}>
                  <AppText style={styles.mainBadgeLabel} color={colors.white}>
                    대표
                  </AppText>
                </View>
              ) : null}
              <AppText style={styles.selectedLabel} color={i === 0 ? colors.white : accent.vivid}>
                {regionNameById(id)}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${regionNameById(id)} 삭제`}
                hitSlop={10}
                onPress={() => onChange(selected.filter((v) => v !== id))}
                style={[styles.removeBtn, i !== 0 && { backgroundColor: accent.tint }]}
              >
                <Svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke={i === 0 ? colors.white : accent.vivid} strokeWidth={3} strokeLinecap="round">
                  <Path d="M6 6l12 12M18 6L6 18" />
                </Svg>
              </Pressable>
            </View>
          ))}
          {selected.length < MAX_REGIONS ? (
            <Pressable accessibilityRole="button" accessibilityLabel="지역 추가" onPress={() => inputRef.current?.focus()} style={styles.addSlot}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={SIGNUP.inkSoft} strokeWidth={2.4} strokeLinecap="round">
                <Path d="M12 5v14M5 12h14" />
              </Svg>
              <AppText style={styles.addLabel} color={SIGNUP.inkSoft}>
                추가
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionTitleRow}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={accent.vivid} strokeWidth={2} strokeLinejoin="round">
            <Path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
          </Svg>
          <AppText style={styles.sectionTitle} color={SIGNUP.ink}>
            시·도에서 고르기
          </AppText>
        </View>
        {list.length ? (
          <View style={styles.grid}>
            {list.map((r) => {
              const on = selected.includes(r.id);
              return (
                <Pressable
                  key={r.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={r.name}
                  onPress={() => (on ? onChange(selected.filter((v) => v !== r.id)) : add(r.id))}
                  style={({ pressed }) => [styles.tile, on ? { backgroundColor: accent.vivid, borderColor: accent.vivid } : styles.tileOff, pressed && { opacity: 0.85 }]}
                >
                  <AppText style={[styles.tileLabel, on && { fontWeight: "700" }]} color={on ? colors.white : SIGNUP.inkSoft}>
                    {r.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.noResult}>
            <AppText style={styles.noResultTitle} color={SIGNUP.ink}>
              &apos;{q}&apos; 검색 결과가 없습니다.
            </AppText>
            <AppText style={styles.small} color={SIGNUP.inkSoft}>
              정확한 시·도 이름을 입력해 보세요. (예: 서울, 경기, 제주)
            </AppText>
          </View>
        )}
      </View>

      {error ? (
        <AppText style={styles.small} color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </StepLayout>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: "row", gap: 8 },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: SIGNUP.field,
  },
  searchInput: { flex: 1, fontSize: 15, color: SIGNUP.ink, paddingVertical: 0 },
  locate: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  locateLabel: { fontSize: 14, fontWeight: "600" },
  section: { gap: 12 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  bullet: { width: 8, height: 8, borderRadius: 4 },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  sectionCount: { fontSize: 14, fontWeight: "600" },
  selectedRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  // 시안 4/4: 선택 지역 카드 (bg-surface-container-low · rounded-2xl)
  selectedCard: { padding: 14, borderRadius: 16, backgroundColor: SIGNUP.field, borderWidth: 1, borderColor: "rgba(206,195,211,0.3)", gap: 10 },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 10,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: 999,
  },
  selectedChipSub: { backgroundColor: colors.white, borderWidth: 1 },
  mainBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: "rgba(255,248,248,0.2)" },
  mainBadgeLabel: { fontSize: 10, fontWeight: "700" },
  selectedLabel: { fontSize: 12, fontWeight: "600" },
  removeBtn: { width: 20, height: 20, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.15)", alignItems: "center", justifyContent: "center" },
  addSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: SIGNUP.outline,
  },
  addLabel: { fontSize: 11, fontWeight: "700" },
  // 시안 4/4 시·도 탭: px-3 py-1.5 · 12px · 선택은 secondary
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tile: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  tileOff: { backgroundColor: "#F5ECED", borderColor: "rgba(206,195,211,0.3)" },
  tileLabel: { fontSize: 13, fontWeight: "500" },
  noResult: { padding: 20, borderRadius: 16, backgroundColor: SIGNUP.field, gap: 6 },
  noResultTitle: { fontSize: 14, fontWeight: "600" },
  small: { fontSize: 12, lineHeight: 17, fontWeight: "400" },
});
