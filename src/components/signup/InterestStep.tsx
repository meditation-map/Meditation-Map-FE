import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { toggleValue } from "@/components/profile/accountRules";
import { buildInterestGroups, ownerKeywords, type InterestGroupIcon } from "@/components/signup/interestGroups";
import StepLayout, { SIGNUP } from "@/components/signup/StepLayout";
import AppText from "@/components/ui/AppText";
import { useCatalogStore, type InterestDto } from "@/stores/catalogStore";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  step: number;
  /** 관리자 관심사 */
  interests: InterestDto[];
  selected: string[];
  onChange: (next: string[]) => void;
  onBack?: () => void;
  onSkip: () => void;
  onNext: () => void;
};

/**
 * 가입 3/4 — 관심사 (시안 3_3_4).
 * 칩은 화면에 고정하지 않는다: 관리자 관심사 + 센터장·주인이 등록한 키워드(전문가 클래스 종류·장소 테마)를
 * 분류별 묶음(요가 수련 / 명상 & 사운드 / 전통 & 치유 / 기타)으로 보여 준다 — interestGroups.ts.
 */
export default function InterestStep({ step, interests, selected, onChange, onBack, onSkip, onNext }: Props) {
  const accent = useAccent();
  const experts = useCatalogStore((s) => s.experts);
  const places = useCatalogStore((s) => s.places);
  // selected 는 묶음을 만들 때 "사라지지 않게"만 쓰므로, 고를 때마다 칩 순서가 바뀌지 않게 처음 값으로 고정한다
  const initialSelected = useMemo(() => selected, []); // eslint-disable-line react-hooks/exhaustive-deps
  const groups = useMemo(
    () => buildInterestGroups(interests, ownerKeywords(experts, places), initialSelected),
    [interests, experts, places, initialSelected]
  );

  return (
    <StepLayout
      step={step}
      onBack={onBack}
      right={{ label: "건너뛰기", onPress: onSkip }}
      title="어떤 공간을 찾고 계세요?"
      subtitle="선호하는 수련과 치유 방식을 알려주세요. (다중 선택 가능)"
      cta={{ title: "다음", onPress: onNext, arrow: true }}
    >
      {groups.length ? (
        <View style={styles.groups}>
          {groups.map((g) => (
            <View key={g.title} style={styles.group}>
              <View style={styles.groupHead}>
                <GroupIcon icon={g.icon} />
                <AppText style={styles.groupTitle} color="#1A111A">
                  {g.title}
                </AppText>
              </View>
              <View style={styles.chips}>
                {g.items.map((name) => {
                  const on = selected.includes(name);
                  return (
                    <Pressable
                      key={name}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={name}
                      onPress={() => onChange(toggleValue(selected, name))}
                      style={({ pressed }) => [styles.chip, on ? { backgroundColor: accent.p600, borderColor: accent.p600 } : styles.chipOff, pressed && { transform: [{ scale: 0.95 }] }]}
                    >
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={on ? colors.white : SIGNUP.outlineText} strokeOpacity={on ? 1 : 0.6} strokeWidth={2.6} strokeLinecap="round">
                        {on ? <Path d="M5 12l5 5L20 7" /> : <Path d="M12 5v14M5 12h14" />}
                      </Svg>
                      <AppText style={[styles.chipLabel, on && styles.chipLabelOn]} color={on ? colors.white : "#1A111A"}>
                        {name}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <AppText style={styles.empty} color={SIGNUP.inkSoft}>
          관심사 목록을 불러오지 못했어요. 건너뛰고 나중에 마이페이지에서 설정할 수 있어요.
        </AppText>
      )}
    </StepLayout>
  );
}

/** 시안 묶음 아이콘 (self_improvement · spa · temple_buddhist) */
function GroupIcon({ icon }: { icon: InterestGroupIcon }) {
  const c = useAccent().vivid;
  if (icon === "yoga") {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Circle cx={12} cy={5} r={2} />
        <Path d="M4 11c3 1 5 1 8 1s5 0 8-1M12 12v4M7 20l5-4 5 4" />
      </Svg>
    );
  }
  if (icon === "meditation") {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round">
        <Path d="M12 4c2 2.5 3 5 3 7.5S13.6 17 12 18c-1.6-1-3-3.6-3-6.5S10 6.5 12 4z" />
        <Path d="M12 18c-4 0-7-2.5-8-7 3 0 5.5 1 7 3M12 18c4 0 7-2.5 8-7-3 0-5.5 1-7 3" />
      </Svg>
    );
  }
  if (icon === "tradition") {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M3 9c3 0 6-2 9-5 3 3 6 5 9 5M5 9v11h14V9M9 20v-5h6v5M3 20h18" />
      </Svg>
    );
  }
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill={c} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 28 },
  group: { gap: 10 },
  groupHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  groupTitle: { fontSize: 14, fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  // 시안 3/4: h-10 · px-3.5 · 14px
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipOff: { backgroundColor: SIGNUP.field, borderColor: "transparent" },
  chipLabel: { fontSize: 14, fontWeight: "400" },
  chipLabelOn: { fontWeight: "600" },
  empty: { fontSize: 14, lineHeight: 21 },
});
