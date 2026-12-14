import {
  NaverMapMarkerOverlay,
  NaverMapView,
  type NaverMapViewRef,
} from "@mj-studio/react-native-naver-map";
import * as Location from "expo-location";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import {
  buildMapMarkers,
  clusterLabel,
  nextClusterZoom,
  regionForPlaces,
  type LatLng,
} from "@/components/map/placeClustering";
import type { MeditationPlace } from "@/services/meditation/types";
import { toast } from "@/stores/toastStore";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

/* 웹 표지판 마커와 같은 한 톤 밝은 바이올렛 */
const SEOUL = { latitude: 37.5665, longitude: 126.978 };
const INITIAL_ZOOM = 11;

type Props = {
  places: MeditationPlace[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  /** 빈 지도를 누르면 피크 카드를 닫는다 */
  onTapMap?: () => void;
  /** 바뀔 때마다 places 전체가 보이도록 카메라를 맞춘다 (지역 칩 변경 등) */
  fitKey: string;
  /** "내 위치" 버튼을 하단에서 띄울 거리 (피크 카드가 열리면 그 위로) */
  controlsBottom?: number;
};

/**
 * 웹 PlacesClusterMap 대응 — 네이버 지도(네이티브)에 명상지 마커를 줌에 따라 묶어 보여 준다.
 * 좌표는 저장 좌표가 없으면 `approximateLatLngForPlace` 근사값(클라이언트 지오코딩은 비밀키가 필요해 옮기지 않음).
 */
export default function PlacesClusterMap({
  places,
  selectedPlaceId,
  onSelectPlace,
  onTapMap,
  fitKey,
  controlsBottom = 20,
}: Props) {
  const mapRef = useRef<NaverMapViewRef>(null);
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [myPos, setMyPos] = useState<LatLng | null>(null);
  const [locPending, setLocPending] = useState(false);
  // 마커도 React 로 그리므로 모드가 바뀌면 새 색으로 다시 그려진다
  const accent = useAccent();

  const markers = useMemo(() => buildMapMarkers(places, Math.round(zoom)), [places, zoom]);

  // 목록(지역)이 바뀌면 전체가 보이도록 맞춘다 — 웹 fitBounds 대응
  useEffect(() => {
    if (!ready) return;
    const region = regionForPlaces(places);
    if (region) mapRef.current?.animateRegionTo({ ...region, duration: 500 });
    // places 는 fitKey 와 함께 바뀌므로 fitKey 로만 다시 맞춘다 (찜 토글 등으로 카메라가 튀지 않게)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, fitKey]);

  // 이미 권한이 있으면 내 위치 점을 계속 갱신 (웹 watchPosition 대응). 권한 요청은 버튼을 눌렀을 때만.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    let sub: Location.LocationSubscription | null = null;
    void (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!perm.granted || cancelled) return;
        const s = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, distanceInterval: 20 },
          (pos) => setMyPos({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        );
        if (cancelled) s.remove();
        else sub = s;
      } catch {
        // 위치 서비스가 꺼져 있으면 점만 안 보인다
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [ready]);

  const moveTo = (p: LatLng) => {
    mapRef.current?.animateCameraTo({ latitude: p.lat, longitude: p.lng, zoom: 16, duration: 500 });
  };

  const onMyLocation = async () => {
    if (myPos) {
      moveTo(myPos);
      return;
    }
    setLocPending(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        toast.info("위치 권한을 허용하면 내 주변 명상 장소를 볼 수 있어요.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setMyPos(p);
      moveTo(p);
    } catch {
      toast.error("현재 위치를 가져오지 못했어요. 위치 서비스가 켜져 있는지 확인해 주세요.");
    } finally {
      setLocPending(false);
    }
  };

  return (
    <View style={styles.root}>
      <NaverMapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        accessibilityLabel="명상지 지도"
        initialCamera={{ ...SEOUL, zoom: INITIAL_ZOOM }}
        isExtentBoundedInKorea
        locale="ko"
        isShowZoomControls={false}
        isShowLocationButton={false}
        isShowScaleBar={false}
        isShowCompass={false}
        isTiltGesturesEnabled={false}
        locationOverlay={
          myPos
            ? { isVisible: true, position: { latitude: myPos.lat, longitude: myPos.lng } }
            : { isVisible: false }
        }
        onInitialized={() => setReady(true)}
        onCameraIdle={(cam) => {
          if (typeof cam.zoom === "number" && Math.round(cam.zoom) !== Math.round(zoom)) setZoom(cam.zoom);
        }}
        onTapMap={() => onTapMap?.()}
      >
        {/*
          지도가 준비되기 전에는 마커를 그리지 않는다. Android 라이브러리는 준비 전 추가를 getMapAsync 로
          미루는데, 그 사이 React 가 마커를 지우면 동기 목록(overlays)이 비어 있어
          `Index 1 out of bounds for length 0` 으로 죽는다 (에뮬레이터에서 실제 재현).
        */}
        {ready && markers.map((m) => {
          if (m.kind === "place") {
            const selected = m.placeId === selectedPlaceId;
            return (
              <NaverMapMarkerOverlay
                key={m.key}
                latitude={m.lat}
                longitude={m.lng}
                image={{ symbol: "black" }}
                tintColor={selected ? accent.p600 : accent.p300}
                width={selected ? 30 : 24}
                height={selected ? 40 : 32}
                zIndex={selected ? 10 : 1}
                isHideCollidedCaptions
                caption={{
                  text: m.name,
                  textSize: 11,
                  color: accent.p700,
                  haloColor: colors.white,
                  requestedWidth: 88,
                }}
                onTap={() => onSelectPlace(m.placeId)}
              />
            );
          }
          return (
            <NaverMapMarkerOverlay
              key={m.key}
              latitude={m.lat}
              longitude={m.lng}
              image={{ symbol: m.count >= 10 ? "highDensityCluster" : "mediumDensityCluster" }}
              width={38}
              height={38}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={5}
              caption={{ text: clusterLabel(m.count), align: "Center", color: colors.white, textSize: m.count > 9 ? 11 : 13 }}
              onTap={() =>
                mapRef.current?.animateCameraTo({
                  latitude: m.lat,
                  longitude: m.lng,
                  zoom: nextClusterZoom(Math.round(zoom)),
                  duration: 400,
                })
              }
            />
          );
        })}
      </NaverMapView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="현재 위치로 이동"
        accessibilityState={{ disabled: !ready || locPending, busy: locPending }}
        disabled={!ready || locPending}
        onPress={() => void onMyLocation()}
        style={({ pressed }) => [
          styles.locBtn,
          { bottom: controlsBottom },
          (!ready || locPending) && { opacity: 0.45 },
          pressed && { opacity: 0.85 },
        ]}
      >
        {locPending ? (
          <ActivityIndicator color={accent.p600} />
        ) : (
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={accent.p600} strokeWidth={2} strokeLinecap="round">
            <Circle cx={12} cy={12} r={7} />
            <Circle cx={12} cy={12} r={1.5} fill={accent.p600} stroke="none" />
            <Path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
          </Svg>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg100 },
  locBtn: {
    position: "absolute",
    right: 14,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
