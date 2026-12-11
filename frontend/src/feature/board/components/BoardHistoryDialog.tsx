"use client";
import { X } from "lucide-react";
import QueryFeedback from "@/core/components/QueryFeedback";
import ModalFrame from "@/core/components/ModalFrame";
import type { useBoard } from "../controller/use-board";
const date = (value: string) => new Date(value).toLocaleString("ko-KR");
const actions = { CREATE: "작성", UPDATE: "수정", DELETE: "삭제" };
type BoardHistoryDialogProps = Pick<ReturnType<typeof useBoard>, "member" | "modalError" | "historyId" | "setHistoryId" | "historyPage" | "setHistoryPage" | "history" | "historyLoading"> & { queryError: Error | null; onRetry: () => void };
export default function BoardHistoryDialog({
  member,
  modalError,
  historyId,
  setHistoryId,
  historyPage,
  setHistoryPage,
  queryError, onRetry,
  history,
  historyLoading
}: BoardHistoryDialogProps) {
  return (member && historyId !== null && <ModalFrame labelledBy="board-history-title" busy={historyLoading} onClose={() => setHistoryId(null)}>
    <div className="modal-heading">
      <div>
        <h2 id="board-history-title">변경 이력 #{historyId}</h2>
        <p>작성자와 관리자만 볼 수 있는 기록입니다.</p>
      </div>
      <button
        className="icon-button"
        aria-label="변경 이력 닫기"
        disabled={historyLoading}
        onClick={() => setHistoryId(null)}
      >
        <X size={18} />
      </button>
    </div>
    <QueryFeedback error={queryError} onRetry={onRetry} />{history?.content.length === 0 && <p>변경 이력이 없습니다.</p>}{historyLoading && <p role="status">이력을 불러오는 중…</p>}{modalError && <p className="board-error" role="alert">{modalError}</p>}<div className="board-history">{history?.content.map(item => <article key={item.id}>
      <span>{actions[item.action]} · v{item.postVersion}</span>
      <h3>{item.title}</h3>
      <p>{item.actorName} · {date(item.occurredAt)}</p>
      <details>
        <summary>저장된 본문 확인</summary>
        <div className="board-body">{item.body}</div>
      </details>
    </article>)}</div>{history && <div className="modal-actions">
      <button disabled={historyLoading || historyPage === 0} onClick={() => { setHistoryPage(p => p - 1); }}>이전</button>
      <span>{historyPage + 1} / {Math.max(1, history.totalPages)}</span>
      <button disabled={historyLoading || historyPage + 1 >= history.totalPages} onClick={() => { setHistoryPage(p => p + 1); }}>다음</button>
    </div>}</ModalFrame>);
}
