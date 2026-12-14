import { MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { errorText } from "../../hooks/useLoad";
import {
  hasNaverKey,
  loadNaverMaps,
  naverAuthFailed,
  onNaverAuthFailure,
  searchAddress,
  type GeocodeResult,
  type NaverMaps,
} from "../../services/naverMap";

/** 주소 + 지도 좌표. 주소를 검색해 고르고, 마커를 끌어 위치를 바로잡는다 */
export function LocationPicker({
  address,
  lat,
  lng,
  onChange,
}: {
  address: string;
  lat?: number;
  lng?: number;
  onChange: (v: { address?: string; lat?: number; lng?: number }) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<NaverMaps>(null);
  const marker = useRef<NaverMaps>(null);
  const [state, setState] = useState<"loading" | "ready" | "off" | "denied">(
    !hasNaverKey ? "off" : naverAuthFailed() ? "denied" : "loading"
  );
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });

  useEffect(() => {
    let alive = true;
    const stop = onNaverAuthFailure(() => alive && setState("denied"));
    void loadNaverMaps().then((m) => {
      if (!alive) return;
      if (!m || !box.current) return setState(naverAuthFailed() ? "denied" : "off");
      try {
        build(m);
      } catch {
        setState(naverAuthFailed() ? "denied" : "off");
      }
    });
    const build = (m: NaverMaps) => {
      const center = new m.LatLng(lat ?? 37.5665, lng ?? 126.978);
      map.current = new m.Map(box.current, { center, zoom: lat != null ? 16 : 11 });
      marker.current = new m.Marker({ position: center, map: lat != null ? map.current : null, draggable: true });
      m.Event.addListener(marker.current, "dragend", () => {
        const p = marker.current.getPosition();
        change.current({ lat: +p.lat().toFixed(6), lng: +p.lng().toFixed(6) });
      });
      m.Event.addListener(map.current, "click", (e: NaverMaps) => {
        marker.current.setPosition(e.coord);
        marker.current.setMap(map.current);
        change.current({ lat: +e.coord.lat().toFixed(6), lng: +e.coord.lng().toFixed(6) });
      });
      setState("ready");
    };
    return () => {
      alive = false;
      stop();
      // 네이버 지도 destroy 는 인증 실패 등으로 반쯤 만들어진 지도에서 예외를 던진다 — 화면 전체가 죽지 않게 막는다
      try {
        map.current?.destroy?.();
      } catch {
        // 무시
      }
      map.current = null;
    };
    // 지도는 한 번만 만든다. 좌표가 바뀌면 아래 효과가 마커를 옮긴다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = (window as NaverMaps).naver?.maps;
    if (state !== "ready" || lat == null || lng == null || !m) return;
    const p = new m.LatLng(lat, lng);
    marker.current.setPosition(p);
    marker.current.setMap(map.current);
  }, [lat, lng, state]);

  const search = async () => {
    if (!address.trim()) return;
    setSearching(true);
    setMessage(null);
    try {
      const found = await searchAddress(address);
      setResults(found);
      if (!found.length) setMessage("검색 결과가 없어요. 도로명 주소로 다시 찾아보세요.");
    } catch (e) {
      setMessage(errorText(e, "주소를 찾지 못했어요."));
    } finally {
      setSearching(false);
    }
  };
  const pick = (r: GeocodeResult) => {
    onChange({ address: r.address, lat: +r.lat.toFixed(6), lng: +r.lng.toFixed(6) });
    setResults(null);
    const m = (window as NaverMaps).naver?.maps;
    if (m && map.current) {
      map.current.setCenter(new m.LatLng(r.lat, r.lng));
      map.current.setZoom(r.approximate ? 14 : 17);
    }
    if (r.approximate) setMessage("대략적인 위치예요. 지도에서 마커를 끌어 정확한 곳으로 옮겨 주세요.");
  };

  return (
    <div className="a-input">
      <span>
        주소·지도 위치
        <em>{lat != null && lng != null ? `${lat}, ${lng}` : "좌표 없음 — 앱이 주소로 위치를 찾아요"}</em>
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={address}
          placeholder="도로명 주소"
          onChange={(e) => onChange({ address: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void search();
            }
          }}
        />
        <button type="button" className="a-btn a-btn-ghost" disabled={searching || state === "off" || state === "denied"} onClick={() => void search()}>
          <Search size={14} /> {searching ? "찾는 중…" : "검색"}
        </button>
      </div>
      {results && results.length > 0 && (
        <div className="a-card" style={{ padding: 6 }}>
          {results.map((r) => (
            <button type="button" key={`${r.address}-${r.lat}`} className="a-saved" onClick={() => pick(r)}>
              <div className="a-saved-row">
                <span className="a-ellipsis">
                  <MapPin size={12} /> {r.address}
                </span>
                {r.approximate && <span className="a-badge b-amber">대략</span>}
              </div>
            </button>
          ))}
        </div>
      )}
      {message && <p className="a-warn" style={{ margin: 0 }}>{message}</p>}
      <div className="a-map-box" ref={box} style={state === "denied" ? { display: "none" } : undefined}>
        {state !== "ready" && (
          <p className="a-empty">
            {state === "loading"
              ? "지도를 불러오는 중…"
              : "지도를 쓸 수 없어요 (EXPO_PUBLIC_NAVER_MAP_CLIENT_ID 확인). 주소만 저장해도 앱이 위치를 찾아요."}
          </p>
        )}
      </div>
      {state === "denied" && (
        <p className="a-banner" style={{ margin: 0 }}>
          네이버 지도 인증에 실패했어요. 네이버 클라우드 콘솔 Maps 앱의 Web 서비스 URL 에 {window.location.origin} 을 등록해 주세요. 주소만
          저장해도 앱이 위치를 찾아요.
        </p>
      )}
      {lat != null && (
        <button type="button" className="a-btn a-btn-ghost" style={{ justifySelf: "start" }} onClick={() => onChange({ lat: undefined, lng: undefined })}>
          좌표 지우기
        </button>
      )}
    </div>
  );
}
