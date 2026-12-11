"use client";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import type { BoardDetail } from "@/feature/board/types";
import { useSession } from "@/feature/auth/controller/queries";
import { useBoardData } from "./queries";

const message = (error: unknown) => error instanceof Error ? error.message : "요청을 처리하지 못했습니다. 다시 시도해 주세요.";

export function useBoard() {
  const session = useSession();
  const member = session.data ?? null;
  const [page, setPage] = useState(0), [deleted, setDeleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<BoardDetail|null>(null);
  const [editor, setEditor] = useState(false), [remove, setRemove] = useState(false);
  const [title, setTitle] = useState(""), [body, setBody] = useState("");
  const [modalError, setModalError] = useState("");
  const [historyId, setHistoryId] = useState<number|null>(null), [historyPage, setHistoryPage] = useState(0);
  const queries = useBoardData(member?.id ?? null, page, deleted, historyId, historyPage);
  const list = member ? queries.list.data : undefined;
  const history = member ? queries.history.data : undefined;
  const loading = session.isPending || (!!member && queries.list.isPending);
  const historyLoading = historyId !== null && queries.history.isPending;
  const load = queries.refresh;
  const generation = useRef(0), sending = useRef(false);
  const resetAuth = useCallback(() => {
    generation.current++; setDetail(null); setEditor(false); setRemove(false); setHistoryId(null);
    setError("로그인이 필요합니다. 메인 화면에서 로그인해 주세요.");
  }, []);
  useEffect(() => {
    window.addEventListener("assetflow:unauthorized", resetAuth);
    const tracker = generation;
    return () => { tracker.current++; window.removeEventListener("assetflow:unauthorized", resetAuth); };
  }, [resetAuth]);
  async function open(id: number) {
    if (sending.current) return;
    sending.current = true; setBusy(true); setError(""); setModalError("");
    try { const version = generation.current; const next = await queries.open.mutateAsync(id); if (version === generation.current) setDetail(next); }
    catch(cause) { setError(message(cause)); }
    finally { sending.current=false; setBusy(false); }
  }
  function showHistory(id: number) {
    setDetail(null); setModalError(""); setHistoryPage(0); setHistoryId(id);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    if (!title.trim() || !body.trim()) { setModalError("제목과 본문을 입력해 주세요."); return; }
    sending.current=true; setBusy(true); setModalError("");
    try {
      const version = generation.current;
      const saved = await queries.save.mutateAsync({ id: detail?.id, title: title.trim(), body: body.trim(), version: detail?.version });
      if (version !== generation.current) return;
      setEditor(false); setDetail(saved); setTitle(""); setBody(""); setNotice("게시글을 저장했습니다.");
    } catch(cause) { setModalError(message(cause)); }
    finally { sending.current=false; setBusy(false); }
  }
  async function deletePost() {
    if (!detail || sending.current) return;
    sending.current=true; setBusy(true); setModalError("");
    try {
      const version = generation.current; await queries.remove.mutateAsync({ id: detail.id, version: detail.version }); if (version !== generation.current) return; setRemove(false); setDetail(null);
      setNotice("게시글을 삭제했습니다. 삭제 이력 탭에서 기록을 확인할 수 있습니다.");
      if(page!==0) setPage(0);
    } catch(cause) { setModalError(message(cause)); }
    finally { sending.current=false; setBusy(false); }
  }

  function startPost() { setDetail(null); setTitle(""); setBody(""); setModalError(""); setEditor(true); }
  function showPosts() { if (deleted) { setDeleted(false); setPage(0); } }
  function showDeleted() { if (!deleted) { setDeleted(true); setPage(0); } }
  function closeDetail() { setDetail(null); setRemove(false); }
  function startEdit() { if (!detail) return; setTitle(detail.title); setBody(detail.body); setModalError(""); setEditor(true); }
  function retryList() { if (session.error) void session.refetch(); else void queries.list.refetch(); }
  return { startPost, showPosts, showDeleted, closeDetail, startEdit, retryList, session, member, page, setPage, deleted, setDeleted, busy, error, notice, detail, setDetail, editor, setEditor, remove, setRemove, title, setTitle, body, setBody, modalError, setModalError, historyId, setHistoryId, historyPage, setHistoryPage, queries, list, history, loading, historyLoading, load, open, showHistory, save, deletePost };
}
