import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { todayKstIso } from "@/services/meditation/placeProgramStatus";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** 기간 고르기 — 시작일을 누르고 끝나는 날을 누른다. 같은 날을 두 번 누르면 하루짜리 */
export function PeriodCalendar({
  start,
  end,
  onChange,
}: {
  start?: string;
  end?: string;
  onChange: (v: { startDate?: string; endDate?: string }) => void;
}) {
  const today = todayKstIso();
  const base = start ?? today;
  const [view, setView] = useState({ y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 });
  const [picking, setPicking] = useState(false);
  const first = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const move = (d: number) => setView(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));

  const click = (day: string) => {
    if (!picking || !start || day < start) {
      onChange({ startDate: day, endDate: day });
      setPicking(true);
    } else {
      onChange({ startDate: start, endDate: day });
      setPicking(false);
    }
  };

  return (
    <div className="a-input">
      <span>
        기간
        <em>{start ? `${start}${end && end !== start ? ` ~ ${end}` : ""}` : "날짜를 눌러 시작일을 고르세요"}{picking ? " · 끝나는 날을 누르세요" : ""}</em>
      </span>
      <div className="a-cal">
        <div className="a-cal-head">
          <button type="button" className="a-icon-btn sm" aria-label="이전 달" onClick={() => move(-1)}>
            <ChevronLeft size={14} />
          </button>
          {view.y}년 {view.m + 1}월
          <button type="button" className="a-icon-btn sm" aria-label="다음 달" onClick={() => move(1)}>
            <ChevronRight size={14} />
          </button>
        </div>
        <div className="a-cal-grid">
          {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const day = iso(view.y, view.m, i + 1);
            const edge = day === start || day === end;
            const inside = !!start && !!end && day > start && day < end;
            return (
              <button
                type="button"
                key={day}
                className={`${edge ? "edge" : ""} ${inside ? "in" : ""} ${day === today ? "today" : ""}`}
                onClick={() => click(day)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
      {start && (
        <button
          type="button"
          className="a-btn a-btn-ghost"
          style={{ justifySelf: "start" }}
          onClick={() => {
            onChange({ startDate: undefined, endDate: undefined });
            setPicking(false);
          }}
        >
          기간 지우기
        </button>
      )}
    </div>
  );
}
