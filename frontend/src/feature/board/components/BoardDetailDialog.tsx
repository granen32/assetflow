"use client";
import { History, X } from "lucide-react";
import ModalFrame from "@/core/components/ModalFrame";
import type { useBoard } from "../controller/use-board";
const date = (value: string) => new Date(value).toLocaleString("ko-KR");
type BoardDetailDialogProps = Pick<ReturnType<typeof useBoard>, "closeDetail" | "startEdit" | "member" | "busy" | "detail" | "editor" | "remove" | "setRemove" | "modalError" | "showHistory" | "deletePost">;
export default function BoardDetailDialog({
  closeDetail,
  startEdit,
  member,
  busy,
  detail,
  editor,
  remove,
  setRemove,
  modalError,
  showHistory,
  deletePost
}: BoardDetailDialogProps) {
  return (member && detail && !editor && <ModalFrame labelledBy="board-detail-title" busy={busy} onClose={closeDetail}>
    <div className="modal-heading">
      <div>
        <h2 id="board-detail-title">{detail.title}</h2>
        <p>{detail.authorName} · {date(detail.updatedAt)} · 버전 {detail.version}</p>
      </div>
      <button
        className="icon-button"
        aria-label="상세 닫기"
        disabled={busy}
        onClick={closeDetail}
      >
        <X size={18} />
      </button>
    </div>
    <div className="board-body">{detail.body}</div>{modalError && <p className="board-error" role="alert">{modalError}</p>}{remove ? <div className="board-delete">
      <p>이 게시글을 삭제할까요? 목록에서 숨겨지고 변경 이력은 보관됩니다.</p>
      <button disabled={busy} className="outline-button" onClick={() => setRemove(false)}>취소</button>
      <button disabled={busy} className="board-danger" onClick={() => void deletePost()}>{busy ? "삭제 중…" : "삭제 확인"}</button>
    </div> : detail.canEdit && <div className="modal-actions">
      <button className="outline-button" onClick={() => showHistory(detail.id)}>
        <History size={14} /> 이력</button>
      <button className="outline-button" onClick={startEdit}>수정</button>
      <button className="board-danger" onClick={() => setRemove(true)}>삭제</button>
    </div>}</ModalFrame>);
}
