import { Plus, Search, Trash2, UserRound } from "lucide-react";
import { useMemo, useState } from "react";

import { KOREA_REGIONS, regionNameById } from "@/data/koreaRegions";
import type { MeditationExpert } from "@/services/meditation/types";
import { DraftBanner } from "../components/editor/DraftBanner";
import { EditorDialog } from "../components/editor/EditorDialog";
import { ChipPicker, cleanLines, Field, LinesField } from "../components/editor/Field";
import { ImageField } from "../components/editor/ImageField";
import { MarkdownField, plainText } from "../components/editor/MarkdownField";
import { useDraft } from "../components/editor/useDraft";
import { ErrorCard } from "../components/ui/ErrorCard";
import { Toggle } from "../components/ui/Toggle";
import { useConfirm } from "../components/ui/useConfirm";
import { adminToast } from "../hooks/useAdminToast";
import { errorText, useLoad } from "../hooks/useLoad";
import { deleteExpert, listExperts, listInterests, saveExpert, type AdminExpertRow } from "../services/adminRepository";
import { reveal } from "../utils/reveal";

const EMPTY: MeditationExpert = {
  id: "",
  name: "",
  avatarUrl: "",
  specialties: [],
  regionIds: [],
  intro: "",
  degrees: [],
  certificates: [],
  careers: [],
  classTypes: [],
  hasCenter: false,
  centerSummary: "",
  centerAddress: "",
  businessRegistrationNumber: "",
  businessOpeningDate: "",
  programs: [],
  reviews: [],
  hidden: false,
};

async function load() {
  const [experts, interests] = await Promise.all([listExperts(), listInterests()]);
  return { experts, classOptions: interests.filter((i) => i.active).map((i) => i.name) };
}

export default function ExpertsPage() {
  const { data, error, reload } = useLoad(load);
  const [editing, setEditing] = useState<AdminExpertRow | "new" | null>(null);
  const [query, setQuery] = useState("");
  const confirm = useConfirm();
  const experts = useMemo(() => data?.experts ?? [], [data]);
  const q = query.trim().toLowerCase();
  const shown = experts.filter((e) =>
    [e.name, ...(e.data.specialties ?? []), ...(e.data.regionIds ?? []).map(regionNameById)].join(" ").toLowerCase().includes(q)
  );

  if (!data) return <ErrorCard error={error} reload={() => void reload()} />;

  return (
    <>
      <div {...reveal(0)}>
        <div className="a-toolbar">
          <label className="a-search">
            <Search size={15} />
            <input value={query} placeholder="이름·전문 분야·지역 검색" onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button type="button" className="a-btn a-btn-primary a-toolbar-end" onClick={() => setEditing("new")}>
            <Plus size={15} /> 전문가 추가
          </button>
        </div>
      </div>
      <div {...reveal(1)}>
        <div className="a-card">
          <div className="a-card-head">
            <div>
              <h3>전문가 {experts.length}명</h3>
              <p className="a-cap">행을 누르면 프로필을 고칠 수 있어요 · 본인이 앱에서 만든 프로필은 {"'본인 계정'"} 표시</p>
            </div>
          </div>
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>이름</th>
                  <th>활동 지역</th>
                  <th>수업</th>
                  <th>센터</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((e) => (
                  <tr
                    key={e.id}
                    className="a-row"
                    tabIndex={0}
                    onClick={() => setEditing(e)}
                    onKeyDown={(ev) => ev.key === "Enter" && setEditing(e)}
                  >
                    <td>
                      <div className="a-name-cell">
                        {e.data.avatarUrl ? (
                          <img className="a-thumb round" src={e.data.avatarUrl} alt="" />
                        ) : (
                          <span className="a-thumb round">
                            <UserRound size={16} />
                          </span>
                        )}
                        <span>
                          <b>{e.name || "이름 없음"}</b>
                          <small>{(e.data.specialties ?? []).slice(0, 3).join(" · ") || "전문 분야 없음"}</small>
                        </span>
                      </div>
                    </td>
                    <td>{(e.data.regionIds ?? []).map(regionNameById).join(", ") || "—"}</td>
                    <td className="a-ellipsis" style={{ maxWidth: 200 }}>
                      {(e.data.classTypes ?? []).join(", ") || "—"}
                    </td>
                    <td>{e.data.hasCenter ? e.data.centerSummary || "있음" : "—"}</td>
                    <td>
                      <span style={{ display: "inline-flex", gap: 6 }}>
                        <span className={`a-badge ${e.data.hidden ? "b-gray" : "b-green"}`}>{e.data.hidden ? "숨김" : "공개"}</span>
                        {e.ownerId && <span className="a-badge b-blue">본인 계정</span>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && <p className="a-empty">{q ? "검색 결과가 없어요" : "등록된 전문가가 없어요"}</p>}
          </div>
        </div>
      </div>
      {editing && (
        <ExpertEditor
          key={editing === "new" ? "new" : editing.id}
          row={editing === "new" ? null : editing}
          classOptions={data.classOptions}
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

function ExpertEditor({
  row,
  classOptions,
  locked,
  ask,
  onClose,
  onSaved,
}: {
  row: AdminExpertRow | null;
  classOptions: string[];
  locked: boolean;
  ask: ReturnType<typeof useConfirm>["ask"];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initial = useMemo<MeditationExpert>(() => ({ ...EMPTY, ...(row?.data ?? {}) }), [row]);
  const [f, setF] = useState<MeditationExpert>(initial);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const draft = useDraft("expert", row?.id ?? "new", f, dirty);
  const set = (patch: Partial<MeditationExpert>) => setF((x) => ({ ...x, ...patch }));
  // 예전에 저장된 수업 종류(지금은 꺼진 관심사)도 선택지로 남긴다
  const classChoices = Array.from(new Set([...classOptions, ...(f.classTypes ?? [])]));

  const problems = [
    !f.name.trim() && "이름을 입력해 주세요",
    f.name.length > 80 && "이름은 80자까지예요",
    f.hasCenter && f.businessOpeningDate && !/^\d{4}-\d{2}-\d{2}$/.test(f.businessOpeningDate) && "개업일은 YYYY-MM-DD 로 입력해 주세요",
  ].filter(Boolean) as string[];

  const cleaned = (): MeditationExpert => ({
    ...f,
    name: f.name.trim(),
    specialties: cleanLines(f.specialties),
    degrees: cleanLines(f.degrees),
    certificates: cleanLines(f.certificates),
    careers: cleanLines(f.careers),
    centerSummary: f.hasCenter ? f.centerSummary?.trim() : "",
    centerAddress: f.hasCenter ? f.centerAddress?.trim() : "",
  });

  const run = async (task: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await task();
      draft.clear();
      adminToast(done);
      await onSaved();
    } catch (e) {
      adminToast(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const close = () =>
    dirty
      ? ask({
          title: "저장하지 않은 내용이 있어요",
          desc: "닫아도 이 브라우저에 임시 저장돼 있어서 다음에 열 때 불러올 수 있어요.",
          label: "닫기",
          tone: "danger",
          run: onClose,
        })
      : onClose();

  return (
    <EditorDialog title={row ? `${row.name} 프로필 수정` : "전문가 추가"} onClose={close} locked={locked} wide>
      {draft.pending && (
        <DraftBanner
          at={draft.pending.at}
          onRestore={() => {
            const v = draft.restore();
            if (v) setF(v);
          }}
          onDiscard={draft.clear}
          onDismiss={draft.dismiss}
        />
      )}
      {row?.ownerId && <p className="a-banner">본인이 앱에서 관리하는 프로필이에요. 여기서 고치면 본인 화면에도 그대로 반영돼요.</p>}
      <div className="a-edit-grid">
        <div className="a-card">
          <p className="a-section-title">기본 정보</p>
          <div className="a-input">
            <span>공개 여부</span>
            <Toggle on={!f.hidden} onChange={(on) => set({ hidden: !on })} label={f.hidden ? "숨김 — 앱에 안 보여요" : "공개 중"} />
          </div>
          <ImageField label="프로필 사진" folder="experts" round value={f.avatarUrl} onChange={(avatarUrl) => set({ avatarUrl })} />
          <Field label="이름" max={80} value={f.name} onChange={(name) => set({ name })} />
          <MarkdownField label="소개" rows={6} value={f.intro} onChange={(intro) => set({ intro })} />
          <ChipPicker
            label="활동 지역"
            options={KOREA_REGIONS.map((r) => ({ id: r.id, label: r.name }))}
            value={f.regionIds}
            onChange={(regionIds) => set({ regionIds })}
          />
          <ChipPicker
            label="수업 종류"
            options={classChoices.map((c) => ({ id: c, label: c }))}
            value={f.classTypes}
            onChange={(classTypes) => set({ classTypes })}
          />
          {!classChoices.length && <p className="a-cap">관심사 화면에서 관심사를 먼저 추가하면 여기서 고를 수 있어요.</p>}

          <p className="a-section-title">경력</p>
          <LinesField label="전문 분야" value={f.specialties} placeholder="호흡 명상" onChange={(specialties) => set({ specialties })} />
          <div className="a-two">
            <LinesField label="학력" value={f.degrees} onChange={(degrees) => set({ degrees })} />
            <LinesField label="자격증" value={f.certificates} onChange={(certificates) => set({ certificates })} />
          </div>
          <LinesField label="주요 경력" rows={4} value={f.careers} onChange={(careers) => set({ careers })} />

          <p className="a-section-title">센터</p>
          <div className="a-input">
            <span>운영하는 센터</span>
            <Toggle on={f.hasCenter} onChange={(hasCenter) => set({ hasCenter })} label={f.hasCenter ? "있음" : "없음"} />
          </div>
          {f.hasCenter && (
            <>
              <Field label="센터 소개" value={f.centerSummary ?? ""} onChange={(centerSummary) => set({ centerSummary })} />
              <Field label="센터 주소" value={f.centerAddress ?? ""} onChange={(centerAddress) => set({ centerAddress })} />
              <div className="a-two">
                <Field
                  label="사업자등록번호"
                  hint="비공개"
                  value={f.businessRegistrationNumber ?? ""}
                  placeholder="123-45-67890"
                  onChange={(businessRegistrationNumber) => set({ businessRegistrationNumber })}
                />
                <Field
                  label="개업일"
                  hint="비공개"
                  type="date"
                  value={f.businessOpeningDate ?? ""}
                  onChange={(businessOpeningDate) => set({ businessOpeningDate })}
                />
              </div>
            </>
          )}

          {problems.length > 0 && dirty && <p className="a-warn">{problems[0]}</p>}
          <div className="a-edit-foot">
            <button
              type="button"
              className="a-btn a-btn-primary"
              disabled={busy || problems.length > 0 || (!!row && !dirty)}
              onClick={() =>
                ask({
                  title: row ? "고친 내용을 저장할까요?" : "전문가를 추가할까요?",
                  desc: f.hidden ? "숨김 상태라 앱에는 보이지 않아요." : "저장하면 앱 전문가 화면에 바로 보여요.",
                  label: row ? "저장" : "추가",
                  run: () => run(() => saveExpert(row?.id ?? null, cleaned()), row ? "저장했어요" : "추가했어요"),
                })
              }
            >
              {row ? "저장" : "추가"}
            </button>
            {dirty && (
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setF(initial)}>
                되돌리기
              </button>
            )}
            {dirty && draft.savedAt && <span className="a-cap">임시저장됨</span>}
            {row && (
              <button
                type="button"
                className="a-btn a-btn-ghost a-btn-del"
                disabled={busy}
                onClick={() =>
                  ask({
                    title: `${row.name} 프로필을 삭제할까요?`,
                    desc: row.ownerId
                      ? "본인 계정과 연결된 프로필이에요. 삭제하면 본인도 프로필을 잃어요. 잠시 내리려면 숨김을 쓰세요."
                      : "삭제하면 되돌릴 수 없어요. 잠시 내리려면 숨김을 쓰세요.",
                    label: "삭제",
                    tone: "danger",
                    run: () => run(() => deleteExpert(row.id), "삭제했어요"),
                  })
                }
              >
                <Trash2 size={14} /> 삭제
              </button>
            )}
          </div>
        </div>
        <aside className="a-card">
          <p className="a-preview-label">미리보기</p>
          <article className="a-preview">
            <div className="a-preview-body" style={{ textAlign: "center", paddingTop: 24 }}>
              <div
                style={{
                  width: 88,
                  height: 88,
                  margin: "0 auto 12px",
                  borderRadius: "50%",
                  background: f.avatarUrl ? `center/cover url("${f.avatarUrl}")` : "#eef0f3",
                }}
              />
              <h4>{f.name || "이름"}</h4>
              <p style={{ color: "#888", fontSize: 12 }}>{f.regionIds.map(regionNameById).join(" · ") || "활동 지역"}</p>
              <div className="tags" style={{ justifyContent: "center", marginBottom: 12 }}>
                {cleanLines(f.specialties).map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
              <p style={{ textAlign: "left" }}>{plainText(f.intro) || "소개를 입력해 주세요"}</p>
              {f.hasCenter && f.centerSummary && (
                <p style={{ textAlign: "left", color: "#6b5d3f" }}>
                  🏠 {f.centerSummary}
                  {f.centerAddress ? ` · ${f.centerAddress}` : ""}
                </p>
              )}
            </div>
          </article>
        </aside>
      </div>
    </EditorDialog>
  );
}
