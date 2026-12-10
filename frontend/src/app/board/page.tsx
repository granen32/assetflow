"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, History, LoaderCircle, Plus, RefreshCw, ShieldCheck, X } from "lucide-react";
import { ApiError, assetApi, BoardDetail, BoardHistory, BoardItem, BoardPage, Member } from "@/lib/api";
import ModalFrame from "@/components/ModalFrame";
import "./board.css";

const date = (value: string) => new Date(value).toLocaleString("ko-KR");
const actions = {CREATE:"작성",UPDATE:"수정",DELETE:"삭제"};
const message = (error: unknown) => error instanceof Error ? error.message : "요청을 처리하지 못했습니다. 다시 시도해 주세요.";

export default function Board() {
  const [member, setMember] = useState<Member|null>(null);
  const [list, setList] = useState<BoardPage<BoardItem>|null>(null);
  const [page, setPage] = useState(0), [deleted, setDeleted] = useState(false);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<BoardDetail|null>(null);
  const [editor, setEditor] = useState(false), [remove, setRemove] = useState(false);
  const [title, setTitle] = useState(""), [body, setBody] = useState("");
  const [modalError, setModalError] = useState("");
  const [historyId, setHistoryId] = useState<number|null>(null), [historyPage, setHistoryPage] = useState(0);
  const [history, setHistory] = useState<BoardPage<BoardHistory>|null>(null), [historyLoading, setHistoryLoading] = useState(false);
  const generation = useRef(0), sending = useRef(false);
  const resetAuth = useCallback(() => {
    setMember(null); setList(null); setDetail(null); setEditor(false); setRemove(false); setHistoryId(null);
    setError("로그인이 필요합니다. 메인 화면에서 로그인해 주세요.");
  }, []);
  const load = useCallback(() => {
    const version = ++generation.current;
    return Promise.all([assetApi.me(),assetApi.boardList(page,deleted)]).then(([current, next]) => {
      if (version === generation.current) { setMember(current); setList(next); setError(""); }
    }).catch(cause => {
      if (version !== generation.current) return;
      if (cause instanceof ApiError && cause.status===401) resetAuth();
      else setError(message(cause));
    }).finally(() => { if (version===generation.current) setLoading(false); });
  }, [page,deleted,resetAuth]);
  useEffect(() => { const tracker = generation; void load(); return () => { tracker.current++; }; }, [load]);
  useEffect(() => { window.addEventListener("assetflow:unauthorized",resetAuth); return () => window.removeEventListener("assetflow:unauthorized",resetAuth); }, [resetAuth]);
  useEffect(() => {
    if (historyId===null) return;
    let active = true;
    void assetApi.boardHistory(historyId,historyPage).then(result => { if(active) setHistory(result); })
      .catch(cause => { if(active) setModalError(message(cause)); }).finally(() => { if(active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [historyId,historyPage]);
  async function open(id: number) {
    if (sending.current) return;
    sending.current = true; setBusy(true); setError(""); setModalError("");
    try { setDetail(await assetApi.boardGet(id)); }
    catch(cause) { setError(message(cause)); }
    finally { sending.current=false; setBusy(false); }
  }
  function showHistory(id: number) {
    setDetail(null); setModalError(""); setHistory(null); setHistoryLoading(true); setHistoryPage(0); setHistoryId(id);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    if (!title.trim() || !body.trim()) { setModalError("제목과 본문을 입력해 주세요."); return; }
    sending.current=true; setBusy(true); setModalError("");
    try {
      const saved = detail ? await assetApi.boardUpdate(detail.id,{title:title.trim(),body:body.trim(),version:detail.version}) : await assetApi.boardCreate({title:title.trim(),body:body.trim()});
      setEditor(false); setDetail(saved); setTitle(""); setBody(""); setNotice("게시글을 저장했습니다."); await load();
    } catch(cause) { setModalError(message(cause)); }
    finally { sending.current=false; setBusy(false); }
  }
  async function deletePost() {
    if (!detail || sending.current) return;
    sending.current=true; setBusy(true); setModalError("");
    try {
      await assetApi.boardDelete(detail.id,detail.version); setRemove(false); setDetail(null);
      setNotice("게시글을 삭제했습니다. 삭제 이력 탭에서 기록을 확인할 수 있습니다.");
      if(page!==0) { setLoading(true); setPage(0); } else await load();
    } catch(cause) { setModalError(message(cause)); }
    finally { sending.current=false; setBusy(false); }
  }
  return <div className="board-shell">
    <aside className="board-sidebar"><Link className="board-logo" href="/">AssetFlow</Link><span>WORKSPACE</span><Link href="/"><ArrowLeft size={17}/> 자산 대시보드</Link><Link href="/board" aria-current="page"><FileText size={17}/> 내부 게시판</Link>{member?.role==="ADMIN" && <Link href="/admin/errors"><ShieldCheck size={17}/> 오류 검증 어드민</Link>}<p>작성자·관리자 권한으로<br/>안전하게 공유하는 업무 기록</p></aside>
    <main className="board-main" aria-busy={loading}>
      <header className="board-heading"><div><p className="eyebrow">TEAM WORKSPACE / COMMUNITY</p><h1>함께 남기는 업무 기록</h1><p>소식과 질문을 공유하고, 변경된 내용은 이력으로 확인하세요.</p></div><button className="primary-button" disabled={!member || busy} onClick={() => { setDetail(null); setTitle(""); setBody(""); setModalError(""); setEditor(true); }}><Plus size={17}/> 글 작성</button></header>
      <section className="board-summary"><article><span>{deleted ? "조회 가능한 삭제 글" : "전체 게시글"}</span><strong>{list?.totalElements ?? "—"}</strong></article><article><span>내 계정</span><strong>{member?.nickname ?? "로그인 필요"}</strong></article><article><span>기록 정책</span><strong>작성 · 수정 · 삭제</strong><small>변경 이력 보관</small></article></section>
      <div className="board-toolbar"><div role="group" aria-label="게시판 조회 구분"><button aria-pressed={!deleted} disabled={loading} onClick={() => { if(deleted) { setLoading(true); setDeleted(false); setPage(0); } }}>게시글</button><button aria-pressed={deleted} disabled={loading} onClick={() => { if(!deleted) { setLoading(true); setDeleted(true); setPage(0); } }}>삭제 이력</button></div><button className="outline-button" disabled={loading} onClick={() => { setLoading(true); void load(); }}><RefreshCw size={14} className={loading ? "spin" : ""}/> 새로고침</button></div>
      {error && <p className="board-error" role="alert">{error} {!member && <Link href="/">로그인하기</Link>}</p>}
      {notice && <p className="board-notice" role="status">{notice}</p>}
      {loading && <p className="board-loading" role="status"><LoaderCircle size={18} className="spin"/> 게시글을 불러오고 있습니다.</p>}
      <section className="board-list"><h2>{deleted ? "삭제된 게시글 기록" : "게시글 목록"}</h2>{deleted && <p className="board-help">본인이 작성한 삭제 글만 표시됩니다. 관리자는 전체 삭제 기록을 볼 수 있습니다.</p>}
        {list?.content.map(item => <article className="board-row" key={item.id}><div className="board-row-icon"><FileText size={20}/></div><div><button className="board-title" disabled={busy} onClick={() => deleted ? showHistory(item.id) : void open(item.id)}>{item.title}</button><p>{item.authorName} <span>·</span> {date(item.updatedAt)} <span>·</span> #{item.id}</p></div><button className="outline-button" disabled={busy} onClick={() => deleted ? showHistory(item.id) : void open(item.id)}>{deleted ? "변경 이력" : "상세 보기"}</button></article>)}
        {!loading && !list?.content.length && <div className="board-empty"><FileText size={32}/><h3>{deleted ? "삭제 기록이 없습니다." : "아직 게시글이 없습니다."}</h3><p>{deleted ? "작성자 또는 관리자에게만 삭제 기록이 표시됩니다." : "첫 번째 소식이나 질문을 남겨 보세요."}</p></div>}
        <footer><button disabled={page===0 || loading} onClick={() => {setLoading(true);setPage(p=>p-1);}}>이전</button><span>{page+1} / {Math.max(1,list?.totalPages ?? 1)}</span><button disabled={loading || !list || page+1>=list.totalPages} onClick={() => {setLoading(true);setPage(p=>p+1);}}>다음</button></footer>
      </section>
    </main>
    {editor && <ModalFrame labelledBy="board-edit-title" busy={busy} onClose={() => setEditor(false)}><div className="modal-heading"><h2 id="board-edit-title">{detail ? "게시글 수정" : "새 게시글"}</h2><button className="icon-button" aria-label="작성 창 닫기" disabled={busy} onClick={() => setEditor(false)}><X size={18}/></button></div><form className="modal-form" onSubmit={save}><label>제목<input required maxLength={120} disabled={busy} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>본문<textarea required maxLength={10000} rows={10} disabled={busy} value={body} onChange={e=>setBody(e.target.value)}/></label><p className="board-help">{body.length.toLocaleString()} / 10,000자 · 저장 시 변경 이력이 남습니다.</p>{modalError && <p className="board-error" role="alert">{modalError}</p>}<div className="modal-actions"><button type="button" className="outline-button" disabled={busy} onClick={() => setEditor(false)}>취소</button><button className="primary-button" disabled={busy}>{busy ? "저장 중…" : "저장"}</button></div></form></ModalFrame>}
    {detail && !editor && <ModalFrame labelledBy="board-detail-title" busy={busy} onClose={() => {setDetail(null);setRemove(false);}}><div className="modal-heading"><div><h2 id="board-detail-title">{detail.title}</h2><p>{detail.authorName} · {date(detail.updatedAt)} · 버전 {detail.version}</p></div><button className="icon-button" aria-label="상세 닫기" disabled={busy} onClick={() => {setDetail(null);setRemove(false);}}><X size={18}/></button></div><div className="board-body">{detail.body}</div>{modalError && <p className="board-error" role="alert">{modalError}</p>}{remove ? <div className="board-delete"><p>이 게시글을 삭제할까요? 목록에서 숨겨지고 변경 이력은 보관됩니다.</p><button disabled={busy} className="outline-button" onClick={() => setRemove(false)}>취소</button><button disabled={busy} className="board-danger" onClick={() => void deletePost()}>{busy ? "삭제 중…" : "삭제 확인"}</button></div> : detail.canEdit && <div className="modal-actions"><button className="outline-button" onClick={() => showHistory(detail.id)}><History size={14}/> 이력</button><button className="outline-button" onClick={() => {setTitle(detail.title);setBody(detail.body);setModalError("");setEditor(true);}}>수정</button><button className="board-danger" onClick={() => setRemove(true)}>삭제</button></div>}</ModalFrame>}
    {historyId!==null && <ModalFrame labelledBy="board-history-title" busy={historyLoading} onClose={() => setHistoryId(null)}><div className="modal-heading"><div><h2 id="board-history-title">변경 이력 #{historyId}</h2><p>작성자와 관리자만 볼 수 있는 기록입니다.</p></div><button className="icon-button" aria-label="변경 이력 닫기" disabled={historyLoading} onClick={() => setHistoryId(null)}><X size={18}/></button></div>{historyLoading && <p role="status">이력을 불러오는 중…</p>}{modalError && <p className="board-error" role="alert">{modalError}</p>}<div className="board-history">{history?.content.map(item => <article key={item.id}><span>{actions[item.action]} · v{item.postVersion}</span><h3>{item.title}</h3><p>{item.actorName} · {date(item.occurredAt)}</p><details><summary>저장된 본문 확인</summary><div className="board-body">{item.body}</div></details></article>)}</div>{history && <div className="modal-actions"><button disabled={historyLoading || historyPage===0} onClick={() => {setHistoryLoading(true);setHistoryPage(p=>p-1);}}>이전</button><span>{historyPage+1} / {Math.max(1,history.totalPages)}</span><button disabled={historyLoading || historyPage+1>=history.totalPages} onClick={() => {setHistoryLoading(true);setHistoryPage(p=>p+1);}}>다음</button></div>}</ModalFrame>}
  </div>;
}
