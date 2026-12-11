"use client";
import "./board.css";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import QueryFeedback from "@/core/components/QueryFeedback";
import { useBoard } from "@/feature/board/controller/use-board";
import BoardSidebar from "./components/BoardSidebar";
import BoardHeader from "./components/BoardHeader";
import BoardSummary from "./components/BoardSummary";
import BoardToolbar from "./components/BoardToolbar";
import BoardPostList from "./components/BoardPostList";
import BoardEditorDialog from "./components/BoardEditorDialog";
import BoardDetailDialog from "./components/BoardDetailDialog";
import BoardHistoryDialog from "./components/BoardHistoryDialog";
export default function Board() {
  const board = useBoard();
  return <div className="board-shell">
    <BoardSidebar member={board.member} />
    <main className="board-main" aria-busy={board.loading}>
      <BoardHeader startPost={board.startPost} member={board.member} busy={board.busy} />
      <BoardSummary member={board.member} deleted={board.deleted} list={board.list} />
      <BoardToolbar
        showPosts={board.showPosts}
        showDeleted={board.showDeleted}
        member={board.member}
        deleted={board.deleted}
        refreshing={board.queries.list.isFetching}
        loading={board.loading}
        load={board.load}
      />
      <QueryFeedback error={board.session.error ?? board.queries.list.error} onRetry={board.retryList} />
      {!board.session.isPending && !board.member && !board.error && <p className="board-error">로그인이 필요합니다. <Link href="/">로그인하기</Link>
      </p>}
      {board.queries.list.isFetching && !board.loading && <QueryFeedback pending label="최신 게시글을 확인하고 있습니다." />}
      {board.error && <p className="board-error" role="alert">{board.error} {!board.member && <Link href="/">로그인하기</Link>}</p>}
      {board.notice && <p className="board-notice" role="status">{board.notice}</p>}
      {board.loading && <p className="board-loading" role="status">
        <LoaderCircle size={18} className="spin" /> 게시글을 불러오고 있습니다.</p>}
      <BoardPostList
        member={board.member}
        page={board.page}
        setPage={board.setPage}
        deleted={board.deleted}
        busy={board.busy}
        failed={board.queries.list.isError}
        list={board.list}
        loading={board.loading}
        open={board.open}
        showHistory={board.showHistory}
      />
    </main>
    <BoardEditorDialog
      member={board.member}
      busy={board.busy}
      detail={board.detail}
      editor={board.editor}
      setEditor={board.setEditor}
      title={board.title}
      setTitle={board.setTitle}
      body={board.body}
      setBody={board.setBody}
      modalError={board.modalError}
      save={board.save}
    />
    <BoardDetailDialog
      closeDetail={board.closeDetail}
      startEdit={board.startEdit}
      member={board.member}
      busy={board.busy}
      detail={board.detail}
      editor={board.editor}
      remove={board.remove}
      setRemove={board.setRemove}
      modalError={board.modalError}
      showHistory={board.showHistory}
      deletePost={board.deletePost}
    />
    <BoardHistoryDialog
      member={board.member}
      modalError={board.modalError}
      historyId={board.historyId}
      setHistoryId={board.setHistoryId}
      historyPage={board.historyPage}
      setHistoryPage={board.setHistoryPage}
      queryError={board.queries.history.error}
      onRetry={() => { void board.queries.history.refetch(); }}
      history={board.history}
      historyLoading={board.historyLoading}
    />
  </div>;
}
