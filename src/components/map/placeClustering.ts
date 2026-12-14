/**
 * 지도 마커 묶음(클러스터) 계산 — 웹 PlacesClusterMap 의 규칙을 그대로 옮긴 순수 함수.
 *
 * 웹은 네이버 JS 지도의 projection 으로 화면 픽셀을 얻었지만, 네이티브 SDK 는 좌표→픽셀 변환이
 * 비동기라 마커 수만큼 브리지를 오가야 한다. 네이버 지도도 256px 타일 웹 메르카토르라서
 * 줌 레벨만 알면 같은 픽셀 거리를 JS 에서 바로 계산할 수 있다.
 */
import type { MeditationPlace } from "@/services/meditation/types";
import { approximateLatLngForPlace } from "@/services/meditation/placeApproxPosition";

export type LatLng = { lat: number; lng: number };

export type MapMarkerModel =
  | { kind: "place"; key: string; placeId: string; name: string; lat: number; lng: number }
  | { kind: "cluster"; key: string; placeIds: string[]; count: number; lat: number; lng: number };

/** 네이버 지도 Region (남서쪽 꼭짓점 + 델타) */
export type MapRegion = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

const TILE_SIZE = 256;

/** 웹과 같은 기준: 줌이 낮을수록 넓게 묶고, 14 이상은 같은 픽셀에 겹칠 때만 묶는다 */
export function clusterThresholdPx(zoom: number): number {
  if (zoom <= 9) return 100;
  if (zoom <= 11) return 72;
  if (zoom <= 13) return 48;
  return 0;
}

/** 위경도 → 해당 줌의 월드 픽셀 좌표 (웹 메르카토르) */
export function projectToPixel({ lat, lng }: LatLng, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const sin = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

/** 픽셀 거리 threshold 이하로 이어지는 점들을 한 묶음으로 (웹 clusterIndices 와 동일한 단일 연결 방식) */
export function clusterIndices(offsets: { x: number; y: number }[], threshold: number): number[][] {
  const rem = new Set<number>(offsets.map((_, i) => i));
  const clusters: number[][] = [];
  const t2 = threshold * threshold;
  while (rem.size > 0) {
    const seed = rem.values().next().value as number;
    const group = new Set<number>([seed]);
    rem.delete(seed);
    let grew = true;
    while (grew) {
      grew = false;
      for (const r of [...rem]) {
        const pr = offsets[r]!;
        for (const g of group) {
          const pg = offsets[g]!;
          const dx = pr.x - pg.x;
          const dy = pr.y - pg.y;
          if (dx * dx + dy * dy <= t2) {
            group.add(r);
            rem.delete(r);
            grew = true;
            break;
          }
        }
      }
    }
    clusters.push([...group]);
  }
  return clusters;
}

/** 장소 목록 + 현재 줌 → 화면에 그릴 마커(단일·묶음) */
export function buildMapMarkers(places: MeditationPlace[], zoom: number): MapMarkerModel[] {
  if (places.length === 0) return [];
  const points = places.map((place) => ({ place, ...approximateLatLngForPlace(place) }));
  const offsets = points.map((p) => projectToPixel(p, zoom));
  const bad = offsets.some((o) => !Number.isFinite(o.x) || !Number.isFinite(o.y));
  const groups = bad ? points.map((_, i) => [i]) : clusterIndices(offsets, clusterThresholdPx(zoom));

  return groups.map((idxs): MapMarkerModel => {
    if (idxs.length === 1) {
      const p = points[idxs[0]!]!;
      return { kind: "place", key: `p:${p.place.id}`, placeId: p.place.id, name: p.place.name, lat: p.lat, lng: p.lng };
    }
    const members = idxs.map((i) => points[i]!);
    const placeIds = members.map((m) => m.place.id).sort();
    const lat = members.reduce((s, m) => s + m.lat, 0) / members.length;
    const lng = members.reduce((s, m) => s + m.lng, 0) / members.length;
    return { kind: "cluster", key: `c:${placeIds.join(",")}`, placeIds, count: members.length, lat, lng };
  });
}

/** 묶음 배지 글자 — 웹과 같이 99 를 넘으면 99+ */
export function clusterLabel(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/** 묶음을 누르면 두 단계 확대 (최대 19) — 웹과 동일 */
export function nextClusterZoom(zoom: number): number {
  return Math.min(zoom + 2, 19);
}

/**
 * 장소들이 모두 보이는 Region. 한 곳뿐이면 주변이 보이도록 최소 범위를 둔다.
 * padRatio 는 가장자리 마커·상단 칩·하단 카드에 가리지 않게 주는 여백 비율.
 */
export function regionForPlaces(places: MeditationPlace[], padRatio = 0.2, minDelta = 0.02): MapRegion | null {
  if (places.length === 0) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const place of places) {
    const { lat, lng } = approximateLatLngForPlace(place);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
  }
  if (!Number.isFinite(minLat)) return null;
  const latSpan = Math.max(maxLat - minLat, minDelta);
  const lngSpan = Math.max(maxLng - minLng, minDelta);
  const cLat = (minLat + maxLat) / 2;
  const cLng = (minLng + maxLng) / 2;
  const latitudeDelta = latSpan * (1 + padRatio * 2);
  const longitudeDelta = lngSpan * (1 + padRatio * 2);
  return {
    latitude: cLat - latitudeDelta / 2,
    longitude: cLng - longitudeDelta / 2,
    latitudeDelta,
    longitudeDelta,
  };
}

/** 지도 탭에서 고른 지역의 장소만 ("all" 이면 전체) */
export function placesInRegion(places: MeditationPlace[], regionId: string): MeditationPlace[] {
  return regionId === "all" ? places : places.filter((p) => p.regionId === regionId);
}
