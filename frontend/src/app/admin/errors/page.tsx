"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, ArrowLeft, CheckCircle2, FlaskConical, LoaderCircle, RefreshCw, ShieldCheck, X } from "lucide-react";
import { ApiError, assetApi, ErrorDashboard, ErrorEvent, ErrorRun, ErrorTestResult } from "@/lib/api";
import Link from "next/link";
import ErrorCharts from "@/components/ErrorCharts";
import ModalFrame from "@/components/ModalFrame";
import "./reports.css";

const date = (value: string) => new Date(value).toLocaleString("ko-KR");
const guide: Record<number, string> = {
  200: "요청이 정상 처리되었습니다. 결과를 확인하세요.",
  400: "입력 형식을 확인하고 값을 수정한 뒤 다시 실행하세요.",
  401: "로그인이 필요합니다. 실제 인증 만료 시 로그인 화면으로 이동하세요.",
  403: "관리자 권한 또는 CSRF 토큰을 확인하세요.",
  500: "일시적인 서버 오류입니다. 잠시 후 재시도하세요.",
};
function explain(error: unknown) {
  if (error instanceof ApiError) return `${error.status} · ${error.message}`;
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return "응답 시간이 초과되었습니다. 서버 상태를 확인하고 재시도하세요.";
  return "서버에 연결할 수 없습니다. 네트워크를 확인하고 재시도하세요.";
}

export default function ErrorReports() {
  const [data, setData] = useState<ErrorDashboard | null>(null);
  const [days, setDays] = useState(7), [status, setStatus] = useState(""), [source, setSource] = useState("all"), [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [access, setAccess] = useState<number | null>(null);
  const [drawer, setDrawer] = useState(false), [busy, setBusy] = useState(false);
  const [scenario, setScenario] = useState(400), [result, setResult] = useState<ErrorTestResult | null>(null), [testError, setTestError] = useState("");
  const [selected, setSelected] = useState<ErrorRun | ErrorEvent | null>(null);
  const [saving, setSaving] = useState(false), [saveError, setSaveError] = useState("");
  const generation = useRef(0), executing = useRef(false);
  const load = useCallback(() => {
    const version = ++generation.current;
    return assetApi.errorDashboard(days, status, source, page).then(next => {
      if (version === generation.current) { setData(next); setAccess(null); setError(""); }
    }).catch(e => {
      if (version === generation.current) {
        setError(explain(e));
        if (e instanceof ApiError && [401, 403].includes(e.status)) { setAccess(e.status); setData(null); setSelected(null); setDrawer(false); }
      }
    }).finally(() => { if (version === generation.current) setLoading(false); });
  }, [days, status, source, page]);
  useEffect(() => { const tracker = generation; void load(); return () => { tracker.current++; }; }, [load]);
  async function run() {
    if (executing.current) return;
    executing.current = true; setBusy(true); setResult(null); setTestError("");
    try { setResult(await assetApi.runErrorTest(scenario)); await load(); }
    catch (e) { setTestError(explain(e)); if (e instanceof ApiError && [401,403].includes(e.status)) await load(); }
    finally { executing.current = false; setBusy(false); }
  }
  async function review(value: "PASS" | "FAIL" | "PENDING") {
    if (!selected || !("expectedStatus" in selected) || saving) return;
    setSaving(true); setSaveError("");
    try { await assetApi.reviewErrorTest(selected.id, value); setSelected({ ...selected, review: value }); await load(); }
    catch (e) { setSaveError(explain(e)); }
    finally { setSaving(false); }
  }
  const selectedRun = selected && "expectedStatus" in selected ? selected : null;
  return <div className="reports">
    <aside className="report-nav"><Link href="/" className="report-brand"><Activity/> AssetFlow</Link><span>INTERNAL CONSOLE</span><Link href="/admin/errors" aria-current="page"><ShieldCheck size={18}/> 오류 분석 보고서</Link><Link href="/"><ArrowLeft size={17}/> 자산 대시보드</Link><p>서버 기록 기반 · 최근 30일 보관<br/>테스트 오류는 실제 장애와 구분합니다.</p></aside>
    <main className="report-main">
      <header><div><p className="eyebrow">OBSERVABILITY / ERROR REPORTS</p><h1>오류 분석·검증 보고서</h1><p>오류 발생부터 화면 대응 검증까지, 한곳에서 확인하세요.</p></div><button className="primary-button" disabled={!data || loading || busy} onClick={() => setDrawer(true)}><FlaskConical size={17}/> 오류 테스트</button></header>
      <div className="report-toolbar"><label>기간<select value={days} onChange={e => { setLoading(true); setDays(Number(e.target.value)); setPage(0); }}>{[1,7,30].map(d => <option key={d} value={d}>최근 {d}일</option>)}</select></label><label>상태 코드<select value={status} onChange={e => { setLoading(true); setStatus(e.target.value); setPage(0); }}><option value="">전체</option>{[400,401,403,404,409,429,500,503].map(s => <option key={s}>{s}</option>)}</select></label><label>발생 구분<select value={source} onChange={e => { setLoading(true); setSource(e.target.value); setPage(0); }}><option value="all">전체 오류</option><option value="actual">실제 요청 오류</option><option value="test">의도적 테스트</option></select></label><button className="outline-button" onClick={() => { setLoading(true); void load(); }} disabled={loading}><RefreshCw size={14} className={loading ? "spin" : ""}/> 새로고침</button></div>
      {error && <div className="report-alert" role="alert">{error} {access === 401 && <Link href="/">로그인하기</Link>}{access === 403 && <span> DB에서 ADMIN 등급을 부여받은 계정으로 로그인해 주세요.</span>}</div>}
      {loading && <p role="status" className="report-loading"><LoaderCircle className="spin" size={18}/> 서버 기록을 조회하고 있습니다.</p>}
      {data && <ErrorCharts data={data} onStatus={value => {
        if (value !== status || page !== 0) { setLoading(true); setStatus(value); setPage(0); }
      }}/>}
      {data && <><section className="report-stats" aria-label="조회 조건에 따른 오류 집계"><article><span>전체 오류</span><strong>{data.total.toLocaleString()}</strong><small>현재 필터 기준</small></article>{[400,401,500].map(code => <article key={code}><span>HTTP {code}</span><strong>{data.counts.find(c => c.status === code)?.count ?? 0}</strong><small>{code === 400 ? "잘못된 요청" : code === 401 ? "인증 필요" : "서버 오류"}</small></article>)}</section><p className="report-meta">최근 발생: {data.latestAt ? date(data.latestAt) : "기록 없음"} · 정상 응답 테스트는 오류 집계에 포함하지 않습니다.</p>
      <section className="report-panel"><h2>오류 발생 이력 <small>{data.total}건</small></h2><div className="report-scroll"><table><thead><tr><th>발생 시각</th><th>상태</th><th>경로</th><th>구분</th><th>응답 시간</th><th>보고서</th></tr></thead><tbody>{data.events.map(event => <tr key={event.id}><td>{date(event.occurredAt)}</td><td><b className={`status-badge s${event.status}`}>{event.status}</b></td><td><code>{event.path}</code></td><td>{event.testRunId ? "테스트" : "실제 요청"}</td><td>{event.durationMs} ms</td><td><button className="report-link" onClick={() => { setSaveError(""); setSelected(data.runs.find(r => r.id === event.testRunId) ?? event); }}>상세 보기</button></td></tr>)}</tbody></table></div>{!data.events.length && <div className="report-empty"><CheckCircle2 size={28}/><p>조회 조건에 해당하는 오류가 없습니다.</p><small>테스트를 실행하거나 조회 조건을 변경해 보세요.</small></div>}<footer><button disabled={page === 0 || loading} onClick={() => { setLoading(true); setPage(p => p-1); }}>이전</button><span>{page+1} / {Math.max(1, Math.ceil(data.total/data.size))}</span><button disabled={(page+1)*data.size >= data.total || loading} onClick={() => { setLoading(true); setPage(p => p+1); }}>다음</button></footer></section>
      <section className="report-panel"><h2>최근 검증 실행 <small>필터와 별개 · 최근 30일 최대 50건</small></h2><div className="report-scroll"><table><thead><tr><th>실행 시각</th><th>기대 / 실제</th><th>HTTP 검증</th><th>화면 수동 확인</th><th>보고서</th></tr></thead><tbody>{data.runs.map(run => <tr key={run.id}><td>{date(run.occurredAt)}</td><td>{run.expectedStatus} / {run.actualStatus ?? "처리 중"}</td><td>{run.actualStatus === null ? "미완료" : run.actualStatus === run.expectedStatus ? "일치" : "불일치"}</td><td>{run.review === "PENDING" ? "확인 대기" : run.review === "PASS" ? "통과" : "실패"}</td><td><button className="report-link" onClick={() => { setSaveError(""); setSelected(run); }}>검증 보고서</button></td></tr>)}</tbody></table></div>{!data.runs.length && <p className="report-empty">아직 실행한 테스트가 없습니다.</p>}</section></>}
      {!data && !loading && !error && <p>기록이 없습니다.</p>}
    </main>
    {drawer && <div className="report-drawer"><ModalFrame labelledBy="test-title" busy={busy} onClose={() => setDrawer(false)}><div className="modal-heading"><div><p className="eyebrow">CONTROLLED SIMULATION</p><h2 id="test-title">오류 대응 테스트</h2></div><button aria-label="테스트 닫기" className="icon-button" disabled={busy} onClick={() => setDrawer(false)}><X size={18}/></button></div><p>실제 HTTP 응답을 재현합니다. 계좌·거래 데이터와 로그인 쿠키는 유지됩니다.</p><label className="report-field">테스트 시나리오<select disabled={busy} value={scenario} onChange={e => { setScenario(Number(e.target.value)); setResult(null); setTestError(""); }}>{[400,401,403,500,200].map(code => <option key={code} value={code}>HTTP {code} · {code === 200 ? "정상 응답" : "오류 재현"}</option>)}</select></label><div className="report-hint">예상 대응: {guide[scenario]}</div>{!data?.testsEnabled && <p className="report-alert">오류 재현이 비활성입니다. 서버에서 ERROR_TESTS_ENABLED=true를 설정하세요.</p>}<button className="primary-button" disabled={busy || !data?.testsEnabled} onClick={() => void run()}>{busy ? <LoaderCircle className="spin" size={17}/> : <FlaskConical size={17}/>} {busy ? "응답 및 기록 검증 중…" : "테스트 실행"}</button><div aria-live="polite">{testError && <p role="alert" className="report-alert">{testError}</p>}{result && <div className={`report-result ${result.status >= 400 ? "failed-response" : ""}`}><b>HTTP {result.status} · {result.status === scenario ? "기대 응답 일치" : "기대 응답 불일치"}</b><p>{result.message}</p><p>{guide[result.status]}</p><small>실행 ID: {result.runId}</small>{result.status === 401 && <p><Link href="/">로그인 화면으로 이동</Link></p>}<button className="outline-button" onClick={() => void run()}>같은 시나리오 재시도</button></div>}</div><p className="report-meta">응답 상태가 일치해도 화면 검증은 완료되지 않습니다. 실행 후 검증 보고서에서 수동 확인 결과를 남기세요.</p></ModalFrame></div>}
    {selected && <ModalFrame labelledBy="detail-title" busy={saving} onClose={() => setSelected(null)}><div className="modal-heading"><div><p className="eyebrow">VALIDATION REPORT</p><h2 id="detail-title">{selectedRun ? "오류 대응 검증 보고서" : "오류 발생 상세"}</h2></div><button className="icon-button" aria-label="보고서 닫기" disabled={saving} onClick={() => setSelected(null)}><X size={18}/></button></div><dl className="report-detail"><dt>기록 ID</dt><dd>{selected.id}</dd><dt>발생 시각</dt><dd>{date(selected.occurredAt)}</dd><dt>응답 시간</dt><dd>{selected.durationMs ?? "미완료"} ms</dd>{selectedRun ? <><dt>기대 / 실제 상태</dt><dd>{selectedRun.expectedStatus} / {selectedRun.actualStatus ?? "미완료"}</dd><dt>HTTP 검증</dt><dd>{selectedRun.actualStatus === null ? "미완료" : selectedRun.actualStatus === selectedRun.expectedStatus ? "일치" : "불일치"}</dd><dt>화면 수동 확인</dt><dd>{selectedRun.review}</dd><dt>실행자 회원 ID</dt><dd>{selectedRun.memberId}</dd></> : "path" in selected && <><dt>상태 / 구분</dt><dd>{selected.status} / {selected.testRunId ? "테스트" : "실제 요청"}</dd><dt>정규화 경로</dt><dd>{selected.path}</dd><dt>대응 안내</dt><dd>{guide[selected.status] ?? "요청 조건과 서버 상태를 확인하세요."}</dd></>}</dl>{selectedRun && <><h3>화면 수동 확인 항목</h3><ul className="report-checks"><li>실행 중 스피너와 중복 실행 방지가 표시됨</li><li>상태 코드에 맞는 오류 문구와 다음 행동이 표시됨</li><li>재시도 또는 로그인 안내가 동작함</li><li>집계와 실행 보고서가 갱신됨</li></ul><p className="report-meta">HTTP 검증과 별개로 위 항목을 직접 확인한 후 저장하세요.</p><div className="report-review"><button disabled={saving || selectedRun.actualStatus === null} onClick={() => void review("PASS")}>화면 확인 통과</button><button disabled={saving || selectedRun.actualStatus === null} onClick={() => void review("FAIL")}>화면 확인 실패</button><button disabled={saving || selectedRun.actualStatus === null} onClick={() => void review("PENDING")}>대기</button></div>{saving && <p role="status">저장 중…</p>}{saveError && <p role="alert">{saveError}</p>}</>}</ModalFrame>}
  </div>;
}
