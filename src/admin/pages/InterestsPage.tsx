import { ArrowDown, ArrowUp, Eye, EyeOff, ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { EditorDialog } from "../components/editor/EditorDialog";
import { Field } from "../components/editor/Field";
import { ImageField } from "../components/editor/ImageField";
import { ErrorCard } from "../components/ui/ErrorCard";
import { useConfirm } from "../components/ui/useConfirm";
import { adminToast } from "../hooks/useAdminToast";
import { errorText, useLoad } from "../hooks/useLoad";
import {
  createInterest,
  deleteInterest,
  listInterests,
  updateInterest,
  type AdminInterest,
} from "../services/adminRepository";
import { reveal } from "../utils/reveal";

type Form = { name: string; description: string; imageUrl: string; category: string };
const LIMIT = { name: 60, description: 300, category: 30 };
const CATEGORY_IDEAS = ["명상", "요가", "호흡", "몸", "마음", "자연"];

export default function InterestsPage() {
  const { data, error, reload } = useLoad(listInterests);
  const [editing, setEditing] = useState<AdminInterest | "new" | null>(null);
  const [form, setForm] = useState<Form>({ name: "", description: "", imageUrl: "", category: "" });
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("전체");
  const confirm = useConfirm();

  const list = useMemo(() => data ?? [], [data]);
  const categories = useMemo(
    () => ["전체", ...Array.from(new Set(list.map((i) => i.category).filter(Boolean) as string[]))],
    [list]
  );
  const shown = filter === "전체" ? list : list.filter((i) => i.category === filter);

  const run = async (task: () => Promise<unknown>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      if (done) adminToast(done);
      await reload();
    } catch (e) {
      adminToast(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const openEditor = (item: AdminInterest | "new") => {
    setEditing(item);
    setForm(
      item === "new"
        ? { name: "", description: "", imageUrl: "", category: filter === "전체" ? "" : filter }
        : { name: item.name, description: item.description ?? "", imageUrl: item.imageUrl ?? "", category: item.category ?? "" }
    );
  };

  const problem = !form.name.trim()
    ? "이름을 입력해 주세요"
    : form.name.length > LIMIT.name
      ? `이름은 ${LIMIT.name}자까지예요`
      : form.description.length > LIMIT.description
        ? `설명은 ${LIMIT.description}자까지예요`
        : form.category.length > LIMIT.category
          ? `분류는 ${LIMIT.category}자까지예요`
          : null;

  const save = () =>
    run(async () => {
      const input = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        imageUrl: form.imageUrl || null,
        category: form.category.trim() || null,
      };
      if (editing === "new") {
        const max = list.reduce((m, i) => Math.max(m, i.sortOrder), 0);
        await createInterest({ ...input, sortOrder: max + 1, active: true });
      } else if (editing) await updateInterest(editing.id, input);
      setEditing(null);
    }, editing === "new" ? "관심사를 추가했어요" : "저장했어요");

  // 순서 바꾸기 — 이웃과 sort_order 를 맞바꾼다 (전체 목록 기준)
  const swap = (item: AdminInterest, dir: -1 | 1) => {
    const idx = list.findIndex((i) => i.id === item.id);
    const other = list[idx + dir];
    if (!other) return;
    const a = item.sortOrder === other.sortOrder ? item.sortOrder + dir : other.sortOrder;
    void run(async () => {
      await updateInterest(item.id, { sortOrder: a });
      await updateInterest(other.id, { sortOrder: item.sortOrder });
    });
  };

  if (!data) return <ErrorCard error={error} reload={() => void reload()} />;

  return (
    <>
      <div {...reveal(0)}>
        <div className="a-toolbar">
          <div className="a-chips">
            {categories.map((c) => (
              <button type="button" key={c} className="a-chip" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                {c}
                {c !== "전체" && <small>{list.filter((i) => i.category === c).length}</small>}
              </button>
            ))}
          </div>
          <button type="button" className="a-btn a-btn-primary a-toolbar-end" onClick={() => openEditor("new")}>
            <Plus size={15} /> 관심사 추가
          </button>
        </div>
      </div>
      <div {...reveal(1)}>
        <div className="a-card">
          <div className="a-card-head">
            <div>
              <h3>관심사 {list.length}개</h3>
              <p className="a-cap">가입 4단계 카드 순서대로 보여요 · 숨긴 관심사는 앱에 나오지 않아요</p>
            </div>
            <span className="a-badge b-green">노출 {list.filter((i) => i.active).length}개</span>
          </div>
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>관심사</th>
                  <th>분류</th>
                  <th>설명</th>
                  <th>상태</th>
                  <th style={{ textAlign: "right" }}>관리</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((it) => {
                  const idx = list.indexOf(it);
                  return (
                    <tr key={it.id}>
                      <td>
                        <div className="a-name-cell">
                          {it.imageUrl ? (
                            <img className="a-thumb" src={it.imageUrl} alt="" />
                          ) : (
                            <span className="a-thumb">
                              <ImageIcon size={16} />
                            </span>
                          )}
                          <b>{it.name}</b>
                        </div>
                      </td>
                      <td>{it.category || "—"}</td>
                      <td className="a-ellipsis" style={{ maxWidth: 320 }}>
                        {it.description || "—"}
                      </td>
                      <td>
                        <span className={`a-badge ${it.active ? "b-green" : "b-gray"}`}>{it.active ? "노출" : "숨김"}</span>
                      </td>
                      <td>
                        <div className="a-row-actions">
                          <button
                            type="button"
                            className="a-icon-btn sm"
                            aria-label="위로"
                            disabled={busy || idx === 0}
                            onClick={() => swap(it, -1)}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="a-icon-btn sm"
                            aria-label="아래로"
                            disabled={busy || idx === list.length - 1}
                            onClick={() => swap(it, 1)}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button type="button" className="a-icon-btn sm" aria-label="수정" onClick={() => openEditor(it)}>
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="a-icon-btn sm"
                            aria-label={it.active ? "숨기기" : "보이기"}
                            disabled={busy}
                            onClick={() =>
                              void run(() => updateInterest(it.id, { active: !it.active }), it.active ? "숨겼어요" : "다시 보이게 했어요")
                            }
                          >
                            {it.active ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button
                            type="button"
                            className="a-icon-btn sm"
                            aria-label="삭제"
                            disabled={busy}
                            onClick={() =>
                              confirm.ask({
                                title: `'${it.name}' 관심사를 삭제할까요?`,
                                desc: "삭제하면 되돌릴 수 없어요. 앱에서 안 보이게만 하려면 숨기기를 쓰세요.",
                                label: "삭제",
                                tone: "danger",
                                run: () => run(() => deleteInterest(it.id), "삭제했어요"),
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
            {!shown.length && <p className="a-empty">관심사가 없어요. 오른쪽 위에서 추가해 보세요.</p>}
          </div>
        </div>
      </div>

      {editing && (
        <EditorDialog title={editing === "new" ? "관심사 추가" : "관심사 수정"} onClose={() => setEditing(null)} locked={confirm.open}>
          <div className="a-card">
            <Field label="이름" max={LIMIT.name} value={form.name} placeholder="예: 숲 명상" onChange={(name) => setForm({ ...form, name })} />
            <Field
              label="분류"
              max={LIMIT.category}
              value={form.category}
              placeholder="예: 명상"
              onChange={(category) => setForm({ ...form, category })}
            />
            <div className="a-chips" style={{ marginTop: -6 }}>
              {CATEGORY_IDEAS.map((c) => (
                <button type="button" key={c} className="a-chip" aria-pressed={form.category === c} onClick={() => setForm({ ...form, category: c })}>
                  {c}
                </button>
              ))}
            </div>
            <label className="a-input">
              <span>
                설명 <em>{form.description.length}/{LIMIT.description}</em>
              </span>
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <ImageField label="카드 사진" folder="interests" value={form.imageUrl} onChange={(imageUrl) => setForm({ ...form, imageUrl })} />
            <div className="a-edit-foot">
              {problem && <p className="a-warn" style={{ margin: 0 }}>{problem}</p>}
              <button type="button" className="a-btn a-btn-primary" disabled={busy || !!problem} onClick={() => void save()}>
                {editing === "new" ? "추가" : "저장"}
              </button>
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setEditing(null)}>
                취소
              </button>
            </div>
          </div>
        </EditorDialog>
      )}
      {confirm.element}
    </>
  );
}
