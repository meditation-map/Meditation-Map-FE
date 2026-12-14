import { formatClock } from "../../utils/format";

export function DraftBanner({
  at,
  onRestore,
  onDiscard,
  onDismiss,
}: {
  at: number;
  onRestore: () => void;
  onDiscard: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="a-banner a-draft-banner">
      <span>저장하지 않은 임시 내용이 있어요 ({formatClock(new Date(at).toISOString())})</span>
      <span className="a-btn-row">
        <button type="button" className="a-btn a-btn-primary" onClick={onRestore}>
          불러오기
        </button>
        <button type="button" className="a-btn a-btn-ghost" onClick={onDiscard}>
          삭제
        </button>
        <button type="button" className="a-btn a-btn-ghost" onClick={onDismiss}>
          닫기
        </button>
      </span>
    </div>
  );
}
