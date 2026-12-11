"use client";
import { RefreshCw } from "lucide-react";
import type { useBoard } from "../controller/use-board";
type BoardToolbarProps = Pick<ReturnType<typeof useBoard>, "showPosts" | "showDeleted" | "member" | "deleted" | "loading" | "load"> & { refreshing: boolean };
export default function BoardToolbar({ showPosts, showDeleted, member, deleted, refreshing, loading, load }: BoardToolbarProps) {
  return (<div className="board-toolbar">
    <div role="group" aria-label="게시판 조회 구분">
      <button aria-pressed={!deleted} disabled={loading} onClick={showPosts}>게시글</button>
      <button aria-pressed={deleted} disabled={loading} onClick={showDeleted}>삭제 이력</button>
    </div>
    <button className="outline-button" disabled={refreshing || !member} onClick={() => { void load(); }}>
      <RefreshCw size={14} className={loading ? "spin" : ""} /> 새로고침</button>
  </div>);
}
