import { memo, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { KOREA_MAP_PATHS, KOREA_MAP_VIEWBOX } from "@/components/region/koreaMapPaths";
import { regionNameById } from "@/data/koreaRegions";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

/** 웹 RegionMap CSS 의 서울·경기·강원 기본색 */
const SOFT_FILL_IDS = new Set(["KR-11", "KR-41", "KR-42"]);
const SOFT_FILL = "#f8e0d8";

interface RegionMapProps {
  activeRegionId?: string;
  activeRegionIds?: string[];
  onSelectRegion: (regionId: string) => void;
  /** 지도 최대 높이(pt). 없으면 가로폭에 맞춘다 */
  maxHeight?: number;
  style?: StyleProp<ViewStyle>;
}

const VIEWBOX = `${KOREA_MAP_VIEWBOX.x} ${KOREA_MAP_VIEWBOX.y} ${KOREA_MAP_VIEWBOX.width} ${KOREA_MAP_VIEWBOX.height}`;
const ASPECT = KOREA_MAP_VIEWBOX.width / KOREA_MAP_VIEWBOX.height;

/**
 * 시·도 선택 지도 (웹 RegionMap 대응).
 * 웹은 SVG 문자열을 innerHTML 로 넣고 좌표로 지역을 찾았지만, 앱은 시·도마다 Path 를 그려 각자 누르게 한다.
 * 웹의 hover 강조는 누르는 동안의 강조로 바꿨다.
 */
function RegionMap({ activeRegionId, activeRegionIds, onSelectRegion, maxHeight, style }: RegionMapProps) {
  const [pressedId, setPressedId] = useState<string | null>(null);
  const accent = useAccent();
  const active = activeRegionIds ?? (activeRegionId ? [activeRegionId] : []);

  return (
    <View
      style={[
        maxHeight
          ? { height: maxHeight, width: maxHeight * ASPECT, maxWidth: "100%", alignSelf: "center" }
          : styles.wrap,
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel="대한민국 행정구역 지도"
    >
      <Svg width="100%" height="100%" viewBox={VIEWBOX} preserveAspectRatio="xMidYMid meet">
        {KOREA_MAP_PATHS.map(({ id, d }) => {
          const highlighted = id === pressedId || active.includes(id);
          const fill = highlighted ? accent.p600 : SOFT_FILL_IDS.has(id) ? SOFT_FILL : colors.buddingPeach;
          return (
            <Path
              key={id}
              d={d}
              fill={fill}
              stroke={colors.dustyRose}
              strokeWidth={1}
              accessibilityLabel={regionNameById(id)}
              onPressIn={() => setPressedId(id)}
              onPressOut={() => setPressedId((cur) => (cur === id ? null : cur))}
              onPress={() => onSelectRegion(id)}
            />
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", aspectRatio: ASPECT },
});

export default memo(RegionMap);
