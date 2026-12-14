import * as Location from "expo-location";
import { useState } from "react";
import { regionNameById } from "@/data/koreaRegions";
import { getRegionIdFromCoordinates } from "@/services/meditation/regionFromLocation";

/**
 * "현재 위치로 지역 맞추기" (웹 navigator.geolocation → expo-location).
 * 찾으면 onFound(regionId) 를 부르고 안내 문구를 남긴다.
 */
export function useCurrentRegion(onFound: (regionId: string) => void) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const locate = async () => {
    setMessage(null);
    setLoading(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        setMessage({ text: "위치 권한이 필요해요. 허용하시거나 목록에서 골라주세요.", error: true });
        return;
      }
      const pos =
        (await Location.getLastKnownPositionAsync({ maxAge: 300_000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const id = getRegionIdFromCoordinates(pos.coords.latitude, pos.coords.longitude);
      if (id) {
        onFound(id);
        setMessage({ text: `${regionNameById(id)} 지역으로 맞췄어요. 맞는지 확인해 주세요.`, error: false });
      } else {
        setMessage({ text: "위치로 시·도를 찾지 못했어요. 목록에서 선택해 주세요.", error: true });
      }
    } catch {
      setMessage({ text: "위치 확인에 실패했어요. 목록에서 선택해 주세요.", error: true });
    } finally {
      setLoading(false);
    }
  };

  return { loading, message, locate };
}
