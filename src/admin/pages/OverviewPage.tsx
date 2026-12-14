import { router } from "expo-router";
import { useMemo, useState } from "react";

import { regionNameById } from "@/data/koreaRegions";

import { BarChart } from "../components/charts/BarChart";
import { Sparkline } from "../components/charts/Sparkline";
import { CountUp } from "../components/ui/CountUp";
import { ErrorCard } from "../components/ui/ErrorCard";
import { Tabs } from "../components/ui/Tabs";
import { useLoad } from "../hooks/useLoad";
import { listPlaces, listSignupTimes, loadCounts } from "../services/adminRepository";
import { formatInt } from "../utils/format";
import { reveal } from "../utils/reveal";

type Unit = "day" | "month";
const kst = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));
// 한국 정오는 UTC 로도 같은 날이라 요일을 그대로 읽어도 된다
const weekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00+09:00`).getUTCDay());

async function load() {
  const since = new Date();
  since.setMonth(since.getMonth() - 12);
  const [counts, signups, places] = await Promise.all([loadCounts(), listSignupTimes(since.toISOString()), listPlaces()]);
  return { counts, signups, places };
}

/** 최근 n 일(또는 n 달) 칸을 만들고 가입 수를 센다 */
function bucket(times: string[], unit: Unit) {
  const n = unit === "day" ? 14 : 12;
  const keys: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    if (unit === "day") d.setDate(d.getDate() - i);
    else d.setMonth(d.getMonth() - i, 15);
    const k = kst(d.toISOString());
    keys.push(unit === "day" ? k : k.slice(0, 7));
  }
  const counts = new Map(keys.map((k) => [k, 0]));
  for (const t of times) {
    const k = unit === "day" ? kst(t) : kst(t).slice(0, 7);
    if (counts.has(k)) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return keys.map((k) => ({ key: k, v: counts.get(k) ?? 0 }));
}

export default function OverviewPage() {
  const { data, error, reload } = useLoad(load);
  const [unit, setUnit] = useState<Unit>("day");
  const series = useMemo(() => (data ? bucket(data.signups, unit) : []), [data, unit]);

  if (!data) return <ErrorCard error={error} reload={() => void reload()} />;
  const { counts, places } = data;

  // 누적 회원 — 지금 회원 수에서 기간 안 가입을 거꾸로 빼며 만든다
  const daily = bucket(data.signups, "day");
  const before = counts.members - daily.reduce((a, d) => a + d.v, 0);
  const cumulative = daily.map((_, i) => before + daily.slice(0, i + 1).reduce((a, d) => a + d.v, 0));
  const today = daily.at(-1)?.v ?? 0;
  const hiddenPlaces = places.filter((p) => p.data.hidden).length;
  const programs = places.reduce((a, p) => a + (p.data.programs?.length ?? 0), 0);
  const byRegion = new Map<string, number>();
  for (const p of places) byRegion.set(p.regionId, (byRegion.get(p.regionId) ?? 0) + 1);

  const kpis = [
    { label: "전체 회원", value: counts.members, note: `오늘 가입 ${formatInt(today)}명`, spark: cumulative, href: null },
    { label: "명상지·센터", value: counts.places, note: hiddenPlaces ? `숨김 ${hiddenPlaces}곳 포함` : "모두 공개 중", href: "/admin/places" as const },
    { label: "행사·프로그램", value: programs, note: "장소에 딸린 전체", href: "/admin/places" as const },
    { label: "전문가", value: counts.experts, note: "등록된 프로필", href: "/admin/experts" as const },
    { label: "관심사", value: counts.interests, note: "가입 카드", href: "/admin/interests" as const },
    { label: "공지", value: counts.notices, note: `지역 ${counts.regions}곳 운영`, href: "/admin/notices" as const },
  ];

  return (
    <>
      <div className="a-grid g-kpi a-kpi-6">
        {kpis.map((k, i) => (
          <div key={k.label} {...reveal(i)}>
            <div
              className="a-card a-kpi"
              role={k.href ? "link" : undefined}
              tabIndex={k.href ? 0 : undefined}
              style={k.href ? { cursor: "pointer" } : undefined}
              onClick={() => k.href && router.replace(k.href)}
              onKeyDown={(e) => e.key === "Enter" && k.href && router.replace(k.href)}
            >
              <p>{k.label}</p>
              <strong>
                <CountUp value={k.value} format={formatInt} />
              </strong>
              <span className="a-cap" style={{ fontSize: 11.5 }}>
                {k.note}
              </span>
              {k.spark && k.spark.length > 1 && <Sparkline data={k.spark} />}
            </div>
          </div>
        ))}
      </div>

      <div className="a-grid g-2-1 a-overview-charts" style={{ marginTop: 28 }}>
        <div {...reveal(6)}>
          <div className="a-card">
            <div className="a-card-head">
              <div>
                <h3>가입 추이</h3>
                <p className="a-cap">
                  {unit === "day" ? "최근 14일 · 보라색은 주말" : "최근 12개월"} · 한국 시간 기준
                </p>
              </div>
              <Tabs
                items={[
                  { id: "day" as const, label: "일별" },
                  { id: "month" as const, label: "월별" },
                ]}
                value={unit}
                onChange={setUnit}
              />
            </div>
            <BarChart
              data={series.map((d) => ({
                label: unit === "day" ? d.key.slice(5).replace("-", "/") : `${Number(d.key.slice(5))}월`,
                v: d.v,
                night: unit === "day" && weekend(d.key),
              }))}
              format={formatInt}
              showEvery={unit === "day" ? 2 : 1}
            />
          </div>
        </div>
        <div {...reveal(7)}>
          <div className="a-card">
            <div className="a-card-head">
              <div>
                <h3>지역별 명상지</h3>
                <p className="a-cap">많은 순 · 숨긴 곳 포함</p>
              </div>
              <span className="a-badge b-green">{formatInt(places.length)}곳</span>
            </div>
            <div className="a-stat-rows">
              {[...byRegion.entries()]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([region, n]) => (
                  <div key={region}>
                    {regionName(region)} <b>{formatInt(n)}</b>
                  </div>
                ))}
            </div>
            {!byRegion.size && <p className="a-empty">아직 등록된 명상지가 없어요</p>}
          </div>
        </div>
      </div>
    </>
  );
}

const regionName = (id: string) => regionNameById(id) || id;
