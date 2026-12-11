"use client";
import { X } from "lucide-react";
import ModalFrame from "@/core/components/ModalFrame";
import type { useBoard } from "../controller/use-board";
type BoardEditorDialogProps = Pick<ReturnType<typeof useBoard>, "member" | "busy" | "detail" | "editor" | "setEditor" | "title" | "setTitle" | "body" | "setBody" | "modalError" | "save">;
export default function BoardEditorDialog({ member, busy, detail, editor, setEditor, title, setTitle, body, setBody, modalError, save }: BoardEditorDialogProps) {
  return (member && editor && <ModalFrame labelledBy="board-edit-title" busy={busy} onClose={() => setEditor(false)}>
    <div className="modal-heading">
      <h2 id="board-edit-title">{detail ? "게시글 수정" : "새 게시글"}</h2>
      <button
        className="icon-button"
        aria-label="작성 창 닫기"
        disabled={busy}
        onClick={() => setEditor(false)}
      >
        <X size={18} />
      </button>
    </div>
    <form className="modal-form" onSubmit={save}>
      <label>제목<input
        required
        maxLength={120}
        disabled={busy}
        value={title}
        onChange={e => setTitle(e.target.value)}
      />
      </label>
      <label>본문<textarea
        required
        maxLength={10000}
        rows={10}
        disabled={busy}
        value={body}
        onChange={e => setBody(e.target.value)}
      />
      </label>
      <p className="board-help">{body.length.toLocaleString()} / 10,000자 · 저장 시 변경 이력이 남습니다.</p>{modalError && <p className="board-error" role="alert">{modalError}</p>}<div className="modal-actions">
        <button
          type="button"
          className="outline-button"
          disabled={busy}
          onClick={() => setEditor(false)}
        >취소</button>
        <button className="primary-button" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
      </div>
    </form>
  </ModalFrame>);
}
