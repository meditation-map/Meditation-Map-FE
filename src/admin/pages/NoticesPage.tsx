import { Eye, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { todayKstIso } from "@/services/meditation/placeProgramStatus";
import { DraftBanner } from "../components/editor/DraftBanner";
import { EditorDialog } from "../components/editor/EditorDialog";
import { Field } from "../components/editor/Field";
import { useDraft } from "../components/editor/useDraft";
import { ErrorCard } from "../components/ui/ErrorCard";
import { useConfirm } from "../components/ui/useConfirm";
import { adminToast } from "../hooks/useAdminToast";
import { errorText, useLoad } from "../hooks/useLoad";
import { deleteNotice, listNotices, saveNotice, type AdminNoticeRow, type NoticePayload } from "../services/adminRepository";
import { reveal } from "../utils/reveal";

type Form = { category: string; title: string; date: string; summary: string; body: string; bullets: string; footer: string };
const LIMIT = { category: 20, title: 80, summary: 200 };
const CATEGORY_IDEAS = ["공지", "업데이트", "이벤트", "점검"];
const BADGE: Record<string, string> = { 공지: "b-blue", 업데이트: "b-green", 이벤트: "b-amber", 점검: "b-red" };

const toParagraphs = (body: string) =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

function toForm(row?: AdminNoticeRow): Form {
  const p = row?.payload;
  return {
    category: p?.category ?? "공지",
    title: p?.title ?? "",
    date: p?.date ?? todayKstIso(),
    summary: p?.summary ?? "",
    body: (p?.details?.paragraphs ?? []).join("\n\n"),
    bullets: (p?.details?.bullets ?? []).join("\n"),
    footer: p?.details?.footer ?? "",
  };
}

function toPayload(f: Form): NoticePayload {
  const paragraphs = toParagraphs(f.body);
  const bullets = f.bullets
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean);
  return {
    category: f.category.trim() || "공지",
    title: f.title.trim(),
    date: f.date,
    summary: f.summary.trim(),
    details: {
      paragraphs: paragraphs.length ? paragraphs : [f.summary.trim() || f.title.trim() || "내용"],
      ...(bullets.length ? { bullets } : {}),
      ...(f.footer.trim() ? { footer: f.footer.trim() } : {}),
    },
  };
}

export default function NoticesPage() {
  const { data, error, reload } = useLoad(listNotices);
  const [editing, setEditing] = useState<AdminNoticeRow | "new" | null>(null);
  const confirm = useConfirm();
  const [query, setQuery] = useState("");
  const list = useMemo(() => data ?? [], [data]);
  const shown = list.filter((n) => `${n.payload.title} ${n.payload.summary}`.toLowerCase().includes(query.trim().toLowerCase()));

  if (!data) return <ErrorCard error={error} reload={() => void reload()} />;

  return (
    <>
      <div {...reveal(0)}>
        <div className="a-toolbar">
          <label className="a-search">
            <input value={query} placeholder="제목·요약 검색" onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button type="button" className="a-btn a-btn-primary a-toolbar-end" onClick={() => setEditing("new")}>
            <Plus size={15} /> 새 공지
          </button>
        </div>
      </div>
      <div {...reveal(1)}>
        <div className="a-card">
          <p className="a-list-title">공지 {list.length}개 · 최신순</p>
          {shown.map((n) => (
            <button type="button" key={n.id} className="a-saved" onClick={() => setEditing(n)}>
              <div className="a-saved-row">
                <span className="a-ellipsis">{n.payload.title || "제목 없는 공지"}</span>
                <span className={`a-badge ${BADGE[n.payload.category] ?? "b-gray"}`}>{n.payload.category || "공지"}</span>
              </div>
              <div className="a-saved-sub">
                <span className="a-ellipsis">{n.payload.summary || "요약 없음"}</span>
                <span>{n.payload.date}</span>
              </div>
            </button>
          ))}
          {!shown.length && <p className="a-empty">{query ? "검색 결과가 없어요" : "공지가 없어요. 새 공지를 써 보세요."}</p>}
        </div>
      </div>
      {editing && (
        <NoticeEditor
          key={editing === "new" ? "new" : editing.id}
          row={editing === "new" ? null : editing}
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

function NoticeEditor({
  row,
  locked,
  ask,
  onClose,
  onSaved,
}: {
  row: AdminNoticeRow | null;
  locked: boolean;
  ask: ReturnType<typeof useConfirm>["ask"];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initial = useMemo(() => toForm(row ?? undefined), [row]);
  const [form, setForm] = useState<Form>(initial);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const draft = useDraft("notice", row?.id ?? "new", form, dirty);
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const problems = [
    !form.title.trim() && "제목을 입력해 주세요",
    !/^\d{4}-\d{2}-\d{2}$/.test(form.date) && "날짜를 YYYY-MM-DD 로 입력해 주세요",
    form.title.length > LIMIT.title && `제목은 ${LIMIT.title}자까지예요`,
    form.summary.length > LIMIT.summary && `요약은 ${LIMIT.summary}자까지예요`,
  ].filter(Boolean) as string[];

  const close = () => {
    if (!dirty) return onClose();
    ask({
      title: "저장하지 않은 내용이 있어요",
      desc: "닫아도 이 브라우저에 임시 저장돼 있어서 다음에 열 때 불러올 수 있어요.",
      label: "닫기",
      tone: "danger",
      run: onClose,
    });
  };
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
  const payload = toPayload(form);

  return (
    <EditorDialog title={row ? "공지 수정" : "새 공지 쓰기"} onClose={close} locked={locked}>
      {draft.pending && (
        <DraftBanner
          at={draft.pending.at}
          onRestore={() => {
            const v = draft.restore();
            if (v) setForm(v);
          }}
          onDiscard={draft.clear}
          onDismiss={draft.dismiss}
        />
      )}
      <div className="a-grid a-notice-editor-grid" style={{ minWidth: 0, alignItems: "start" }}>
        <div className="a-card">
          <div className="a-two">
            <Field label="분류" max={LIMIT.category} value={form.category} onChange={(category) => set({ category })} />
            <Field label="날짜" type="date" value={form.date} onChange={(date) => set({ date })} />
          </div>
          <div className="a-chips" style={{ marginTop: -6 }}>
            {CATEGORY_IDEAS.map((c) => (
              <button type="button" key={c} className="a-chip" aria-pressed={form.category === c} onClick={() => set({ category: c })}>
                {c}
              </button>
            ))}
          </div>
          <Field label="제목" max={LIMIT.title} value={form.title} placeholder="예: 새 명상지 30곳이 추가됐어요" onChange={(title) => set({ title })} />
          <Field label="요약" hint="목록에 보이는 한 줄" max={LIMIT.summary} value={form.summary} onChange={(summary) => set({ summary })} />
          <label className="a-input">
            <span>
              본문 <em>빈 줄로 문단을 나눠요</em>
            </span>
            <textarea rows={8} value={form.body} placeholder={"첫 문단\n\n두 번째 문단"} onChange={(e) => set({ body: e.target.value })} />
          </label>
          <label className="a-input">
            <span>
              글머리 목록 <em>한 줄에 하나씩 · 선택</em>
            </span>
            <textarea rows={3} value={form.bullets} onChange={(e) => set({ bullets: e.target.value })} />
          </label>
          <Field label="맺음말" hint="선택" value={form.footer} onChange={(footer) => set({ footer })} />
          {problems.length > 0 && dirty && <p className="a-warn">{problems[0]}</p>}
          <div className="a-edit-foot">
            <button
              type="button"
              className="a-btn a-btn-primary"
              disabled={busy || problems.length > 0 || (!!row && !dirty)}
              onClick={() =>
                ask({
                  title: row ? "고친 내용을 저장할까요?" : "이 공지를 올릴까요?",
                  desc: "저장하면 앱 공지사항에 바로 보여요.",
                  label: row ? "저장" : "올리기",
                  run: () => run(() => saveNotice(row?.id ?? null, payload), row ? "저장했어요" : "공지를 올렸어요"),
                })
              }
            >
              {row ? "저장" : "올리기"}
            </button>
            {dirty && (
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setForm(initial)}>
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
                    title: "이 공지를 삭제할까요?",
                    desc: "삭제한 공지는 되돌릴 수 없고 앱에서도 바로 사라져요.",
                    label: "삭제",
                    tone: "danger",
                    run: () => run(() => deleteNotice(row.id), "삭제했어요"),
                  })
                }
              >
                <Trash2 size={14} /> 삭제
              </button>
            )}
          </div>
        </div>
        <aside className="a-card">
          <div className="a-card-head">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Eye size={14} /> 미리보기
              </h3>
              <p className="a-cap">앱 공지 상세에 이렇게 보여요</p>
            </div>
          </div>
          <article className="a-preview">
            <div className="a-preview-body">
              <div className="tags">
                <span>{payload.category}</span>
              </div>
              <h4 style={{ marginTop: 10 }}>{payload.title || "제목을 입력해 주세요"}</h4>
              <p style={{ color: "#999", fontSize: 12 }}>{payload.date}</p>
              {payload.details.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              {payload.details.bullets && (
                <ul style={{ margin: "0 0 8px", paddingLeft: 18, color: "#555", fontSize: 13 }}>
                  {payload.details.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
              {payload.details.footer && <p style={{ color: "#888" }}>{payload.details.footer}</p>}
            </div>
          </article>
        </aside>
      </div>
    </EditorDialog>
  );
}
