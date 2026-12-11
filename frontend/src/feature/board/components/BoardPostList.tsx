"use client";
import BoardPostRow from "./BoardPostRow";
import { FileText } from "lucide-react";
import type { useBoard } from "../controller/use-board";
type BoardPostListProps = Pick<ReturnType<typeof useBoard>, "member" | "page" | "setPage" | "deleted" | "busy" | "list" | "loading" | "open" | "showHistory"> & { failed: boolean };
export default function BoardPostList({ member, page, setPage, deleted, busy, failed, list, loading, open, showHistory }: BoardPostListProps) {
  return (<section className="board-list">
    <h2>{deleted ? "삭제된 게시글 기록" : "게시글 목록"}</h2>{deleted && <p className="board-help">본인이 작성한 삭제 글만 표시됩니다. 관리자는 전체 삭제 기록을 볼 수 있습니다.</p>}
    {list?.content.map(item => <BoardPostRow
      key={item.id}
      post={item}
      deleted={deleted}
      busy={busy}
      onOpen={open}
      onHistory={showHistory}
    />)}
    {!loading && !!member && !failed && list?.content.length === 0 && <div className="board-empty">
      <FileText size={32} />
      <h3>{deleted ? "삭제 기록이 없습니다." : "아직 게시글이 없습니다."}</h3>
      <p>{deleted ? "작성자 또는 관리자에게만 삭제 기록이 표시됩니다." : "첫 번째 소식이나 질문을 남겨 보세요."}</p>
    </div>}
    <footer>
      <button disabled={page === 0 || loading} onClick={() => { setPage(p => p - 1); }}>이전</button>
      <span>{page + 1} / {Math.max(1, list?.totalPages ?? 1)}</span>
      <button disabled={loading || !list || page + 1 >= list.totalPages} onClick={() => { setPage(p => p + 1); }}>다음</button>
    </footer>
  </section>);
}
