import { Eye, EyeOff, ImageIcon, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { EditorDialog } from "../components/editor/EditorDialog";
import { ChipPicker, Field } from "../components/editor/Field";
import { ImageField } from "../components/editor/ImageField";
import { ErrorCard } from "../components/ui/ErrorCard";
import { Tabs } from "../components/ui/Tabs";
import { Toggle } from "../components/ui/Toggle";
import { useConfirm } from "../components/ui/useConfirm";
import { adminToast } from "../hooks/useAdminToast";
import { errorText, useLoad } from "../hooks/useLoad";
import {
  deletePromotion,
  listPromotions,
  savePromotion,
  type AdminPromotion,
  type AdminPromotionInput,
  type PromotionKind,
  type PromotionMode,
} from "../services/adminRepository";
import { reveal } from "../utils/reveal";

const KIND_LABEL: Record<PromotionKind, string> = { banner: "상단 배너", popup: "광고 팝업" };
const MODE_LABEL: Record<PromotionMode, string> = { all: "모두", yoga: "요가", meditation: "명상" };
const LIMIT = { title: 80, highlight: 80, body: 300, badge: 20, subBadge: 20, periodLabel: 40, ctaLabel: 30 };

const EMPTY: AdminPromotionInput = {
  kind: "banner",
  mode: "all",
  title: "",
  highlight: null,
  body: null,
  badge: null,
  subBadge: null,
  imageUrl: null,
  periodLabel: null,
  ctaLabel: null,
  linkUrl: null,
  startsAt: null,
  endsAt: null,
  active: true,
  sortOrder: 0,
};

/** 지금 앱에 보이는지 — active 이고 기간 안 */
function liveState(p: AdminPromotion): [string, string] {
  if (!p.active) return ["꺼짐", "b-gray"];
  const now = Date.now();
  if (p.startsAt && Date.parse(p.startsAt) > now) return ["예약", "b-amber"];
  if (p.endsAt && Date.parse(p.endsAt) <= now) return ["기간 끝", "b-gray"];
  return ["노출 중", "b-green"];
}

const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

export default function PromotionsPage() {
  const { data, error, reload } = useLoad(listPromotions);
  const [tab, setTab] = useState<PromotionKind>("banner");
  const [editing, setEditing] = useState<AdminPromotion | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const confirm = useConfirm();
  const list = useMemo(() => data ?? [], [data]);
  const shown = list.filter((p) => p.kind === tab);

  const run = async (task: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await task();
      adminToast(done);
      await reload();
    } catch (e) {
      adminToast(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <ErrorCard error={error} reload={() => void reload()} />;

  return (
    <>
      <div {...reveal(0)}>
        <div className="a-toolbar">
          <Tabs
            items={[
              { id: "banner" as const, label: "상단 배너", count: list.filter((p) => p.kind === "banner").length },
              { id: "popup" as const, label: "광고 팝업", count: list.filter((p) => p.kind === "popup").length },
            ]}
            value={tab}
            onChange={setTab}
          />
          <button type="button" className="a-btn a-btn-primary a-toolbar-end" onClick={() => setEditing("new")}>
            <Plus size={15} /> {KIND_LABEL[tab]} 추가
          </button>
        </div>
      </div>
      <div {...reveal(1)}>
        <div className="a-card">
          <div className="a-card-head">
            <div>
              <h3>{KIND_LABEL[tab]}</h3>
              <p className="a-cap">
                {tab === "banner"
                  ? "홈 맨 위 캐러셀에 순서대로 돌아가요 · 요가/명상 모드별로 나눠 보여 줄 수 있어요"
                  : "앱을 열 때 한 번 뜨는 광고 창이에요 · 켜진 것 중 첫 번째만 떠요"}
              </p>
            </div>
          </div>
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>내용</th>
                  <th>모드</th>
                  <th>기간</th>
                  <th>순서</th>
                  <th>상태</th>
                  <th style={{ textAlign: "right" }}>관리</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const [label, tone] = liveState(p);
                  return (
                    <tr
                      key={p.id}
                      className="a-row"
                      tabIndex={0}
                      onClick={() => setEditing(p)}
                      onKeyDown={(e) => e.key === "Enter" && setEditing(p)}
                    >
                      <td>
                        <div className="a-name-cell">
                          {p.imageUrl ? (
                            <img className="a-thumb" src={p.imageUrl} alt="" />
                          ) : (
                            <span className="a-thumb">
                              <ImageIcon size={16} />
                            </span>
                          )}
                          <span>
                            <b>{p.title}</b>
                            <small>{p.badge || p.highlight || p.body || ""}</small>
                          </span>
                        </div>
                      </td>
                      <td>{MODE_LABEL[p.mode]}</td>
                      <td>
                        {p.startsAt || p.endsAt
                          ? `${p.startsAt ? toLocal(p.startsAt).slice(0, 10) : "…"} ~ ${p.endsAt ? toLocal(p.endsAt).slice(0, 10) : "…"}`
                          : "상시"}
                      </td>
                      <td>{p.sortOrder}</td>
                      <td>
                        <span className={`a-badge ${tone}`}>{label}</span>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="a-row-actions">
                          <button
                            type="button"
                            className="a-icon-btn sm"
                            aria-label={p.active ? "끄기" : "켜기"}
                            disabled={busy}
                            onClick={() => {
                              const { id: _id, ...rest } = p;
                              void run(() => savePromotion(p.id, { ...rest, active: !p.active }), p.active ? "껐어요" : "켰어요");
                            }}
                          >
                            {p.active ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button
                            type="button"
                            className="a-icon-btn sm"
                            aria-label="삭제"
                            disabled={busy}
                            onClick={() =>
                              confirm.ask({
                                title: `'${p.title}'을(를) 삭제할까요?`,
                                desc: "삭제하면 되돌릴 수 없어요. 잠깐 내리려면 끄기를 쓰세요.",
                                label: "삭제",
                                tone: "danger",
                                run: () => run(() => deletePromotion(p.id), "삭제했어요"),
                              })
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!shown.length && <p className="a-empty">{KIND_LABEL[tab]}가 없어요</p>}
          </div>
        </div>
      </div>
      {editing && (
        <PromotionEditor
          key={editing === "new" ? "new" : editing.id}
          row={editing === "new" ? null : editing}
          kind={tab}
          locked={confirm.open}
          ask={confirm.ask}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await reload();
          }}
        />
      )}
      {confirm.element}
    </>
  );
}

function PromotionEditor({
  row,
  kind,
  locked,
  ask,
  onClose,
  onSaved,
}: {
  row: AdminPromotion | null;
  kind: PromotionKind;
  locked: boolean;
  ask: ReturnType<typeof useConfirm>["ask"];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initial = useMemo<AdminPromotionInput>(() => {
    if (!row) return { ...EMPTY, kind };
    const { id: _id, ...rest } = row;
    return rest;
  }, [row, kind]);
  const [f, setF] = useState<AdminPromotionInput>(initial);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const set = (patch: Partial<AdminPromotionInput>) => setF((x) => ({ ...x, ...patch }));
  const text = (k: keyof typeof LIMIT) => (f[k] as string | null) ?? "";
  const setText = (k: keyof typeof LIMIT) => (v: string) => set({ [k]: k === "title" ? v : v || null } as Partial<AdminPromotionInput>);

  const problems = [
    !f.title.trim() && "제목을 입력해 주세요",
    ...(Object.keys(LIMIT) as (keyof typeof LIMIT)[]).map((k) => text(k).length > LIMIT[k] && `${k} 글자 수가 너무 길어요`),
    f.startsAt && f.endsAt && f.startsAt >= f.endsAt && "끝나는 시각이 시작보다 뒤여야 해요",
    f.linkUrl && !/^(\/|https:\/\/)/.test(f.linkUrl) && "링크는 앱 경로(/로 시작) 또는 https 주소여야 해요",
  ].filter(Boolean) as string[];

  const close = () =>
    dirty
      ? ask({ title: "저장하지 않은 내용이 있어요", desc: "닫으면 고친 내용이 사라져요.", label: "닫기", tone: "danger", run: onClose })
      : onClose();

  const save = async () => {
    setBusy(true);
    try {
      await savePromotion(row?.id ?? null, { ...f, title: f.title.trim() });
      adminToast(row ? "저장했어요" : "추가했어요");
      await onSaved();
    } catch (e) {
      adminToast(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EditorDialog title={`${KIND_LABEL[f.kind]} ${row ? "수정" : "추가"}`} onClose={close} locked={locked}>
      <div className="a-grid a-notice-editor-grid" style={{ minWidth: 0, alignItems: "start" }}>
        <div className="a-card">
          <ChipPicker
            label="종류"
            single
            options={[
              { id: "banner" as const, label: "상단 배너" },
              { id: "popup" as const, label: "광고 팝업" },
            ]}
            value={[f.kind]}
            onChange={([kind]) => set({ kind })}
          />
          <ChipPicker
            label="보여 줄 모드"
            single
            options={(Object.keys(MODE_LABEL) as PromotionMode[]).map((id) => ({ id, label: MODE_LABEL[id] }))}
            value={[f.mode]}
            onChange={([mode]) => set({ mode })}
          />
          <Field label="제목" max={LIMIT.title} value={f.title} onChange={setText("title")} />
          {f.kind === "popup" && <Field label="강조 문구" max={LIMIT.highlight} value={text("highlight")} onChange={setText("highlight")} />}
          <label className="a-input">
            <span>
              설명 <em>{text("body").length}/{LIMIT.body}</em>
            </span>
            <textarea rows={3} value={text("body")} onChange={(e) => setText("body")(e.target.value)} />
          </label>
          <div className="a-two">
            <Field label="배지" max={LIMIT.badge} value={text("badge")} placeholder="예: 프리미엄 수련" onChange={setText("badge")} />
            <Field label="작은 배지" max={LIMIT.subBadge} value={text("subBadge")} placeholder="예: 체험 특가" onChange={setText("subBadge")} />
          </div>
          {f.kind === "popup" && (
            <div className="a-two">
              <Field label="기간 문구" max={LIMIT.periodLabel} value={text("periodLabel")} placeholder="예: ~ 5.31까지" onChange={setText("periodLabel")} />
              <Field label="버튼 문구" max={LIMIT.ctaLabel} value={text("ctaLabel")} placeholder="예: 혜택 받고 둘러보기" onChange={setText("ctaLabel")} />
            </div>
          )}
          <Field
            label="누르면 이동"
            hint="앱 경로(/place/123, /map) 또는 https 주소"
            value={f.linkUrl ?? ""}
            onChange={(v) => set({ linkUrl: v.trim() || null })}
          />
          <ImageField label="이미지" folder="promotions" value={f.imageUrl ?? ""} onChange={(v) => set({ imageUrl: v || null })} />
          <div className="a-two">
            <Field label="시작" hint="비우면 바로" type="datetime-local" value={toLocal(f.startsAt)} onChange={(v) => set({ startsAt: fromLocal(v) })} />
            <Field label="끝" hint="비우면 계속" type="datetime-local" value={toLocal(f.endsAt)} onChange={(v) => set({ endsAt: fromLocal(v) })} />
          </div>
          <div className="a-two">
            <Field
              label="순서"
              hint="작을수록 앞"
              type="number"
              value={String(f.sortOrder)}
              onChange={(v) => set({ sortOrder: Number(v) || 0 })}
            />
            <div className="a-input">
              <span>노출</span>
              <Toggle on={f.active} onChange={(active) => set({ active })} label={f.active ? "켜짐" : "꺼짐"} />
            </div>
          </div>
          {problems.length > 0 && dirty && <p className="a-warn">{problems[0]}</p>}
          <div className="a-edit-foot">
            <button type="button" className="a-btn a-btn-primary" disabled={busy || problems.length > 0 || !dirty} onClick={() => void save()}>
              {row ? "저장" : "추가"}
            </button>
            <button type="button" className="a-btn a-btn-ghost" onClick={close}>
              취소
            </button>
          </div>
        </div>
        <aside className="a-card">
          <p className="a-preview-label">미리보기</p>
          {f.kind === "banner" ? (
            <div
              className="a-preview"
              style={{
                position: "relative",
                minHeight: 200,
                padding: 18,
                color: "#fff",
                background: f.imageUrl
                  ? `linear-gradient(180deg,#0000 30%,#000a), center/cover url("${f.imageUrl}")`
                  : f.mode === "yoga"
                    ? "linear-gradient(135deg,#c76b4a,#e5a77c)"
                    : "linear-gradient(135deg,#3f5a8a,#7a8fc0)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
              }}
            >
              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                {f.badge && <span style={{ padding: "3px 9px", borderRadius: 999, background: "#fff3", fontSize: 11 }}>{f.badge}</span>}
                {f.subBadge && <span style={{ padding: "3px 9px", borderRadius: 999, background: "#0003", fontSize: 11 }}>{f.subBadge}</span>}
              </div>
              <b style={{ fontSize: 18, lineHeight: 1.3 }}>{f.title || "제목을 입력해 주세요"}</b>
              {f.body && <p style={{ margin: "6px 0 0", fontSize: 12.5, opacity: 0.9 }}>{f.body}</p>}
            </div>
          ) : (
            <div className="a-preview">
              <div className="a-preview-hero" style={f.imageUrl ? { backgroundImage: `url("${f.imageUrl}")` } : undefined} />
              <div className="a-preview-body" style={{ textAlign: "center" }}>
                {f.highlight && <p style={{ color: "#c76b4a", fontWeight: 700, margin: "0 0 4px" }}>{f.highlight}</p>}
                <h4>{f.title || "제목을 입력해 주세요"}</h4>
                {f.body && <p>{f.body}</p>}
                {f.periodLabel && <p style={{ color: "#999", fontSize: 12 }}>{f.periodLabel}</p>}
                <div style={{ marginTop: 10, padding: "11px 0", borderRadius: 12, background: "#1d1d1f", color: "#fff", fontSize: 13.5 }}>
                  {f.ctaLabel || "자세히 보기"}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </EditorDialog>
  );
}
