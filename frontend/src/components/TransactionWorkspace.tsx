"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Account, assetApi, MonthlySummary, Transaction, TransactionPage, Transfer } from "@/lib/api";
import { formatMoney, minor, validAmount } from "@/lib/money";
import ModalFrame from "@/components/ModalFrame";

const labels = { INCOME: "수입", EXPENSE: "지출", TRANSFER_IN: "이체 입금", TRANSFER_OUT: "이체 출금" };
function localTime(iso = new Date().toISOString()) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
export default function TransactionWorkspace({ accounts, onChanged }: { accounts: Account[]; onChanged: () => Promise<void> }) {
  const eligible = accounts.filter(account => account.currency === "KRW");
  const [selection, setSelection] = useState(eligible[0]?.id ?? 0);
  const account = eligible.find(account => account.id === selection) ?? eligible[0];
  const accountId = account?.id;
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [month, setMonth] = useState(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).format(new Date()));
  const [result, setResult] = useState<TransactionPage | null>(null);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"transaction" | "transfer" | null>(null);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [transferEditing, setTransferEditing] = useState<Transfer | null>(null);
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [amount, setAmount] = useState("");
  const [occurredAt, setOccurredAt] = useState(localTime());
  const [memo, setMemo] = useState("");
  const [destination, setDestination] = useState(0);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const pending = useRef<{ fingerprint: string; key: string } | null>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    const rows = accountId === undefined ? Promise.resolve(null) : assetApi.listTransactions(accountId, page);
    void Promise.all([rows, assetApi.monthly(month)]).then(([rows, totals]) => {
      if (active) { setResult(rows); setSummary(totals); setError(""); }
    }).catch(cause => { if (active) { setResult(null); setSummary(null); setError(cause instanceof Error ? cause.message : "거래 조회에 실패했습니다."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accountId, page, month, revision]);

  function open(mode: "transaction" | "transfer") {
    setEditing(null); setTransferEditing(null); setType("EXPENSE"); setAmount(""); setOccurredAt(localTime()); setMemo("");
    setDestination(eligible.find(item => item.id !== accountId)?.id ?? 0); setError(""); setNotice(""); pending.current = null; setMode(mode);
  }
  async function edit(transaction: Transaction) {
    setError(""); setBusy(true);
    try {
      if (transaction.transferId) {
        const pair = await assetApi.getTransfer(transaction.transferId);
        if (!alive.current) return;
        setTransferEditing(pair); setEditing(null); setMode("transfer");
      } else {
        setEditing(transaction); setTransferEditing(null); setType(transaction.type === "INCOME" ? "INCOME" : "EXPENSE"); setMode("transaction");
      }
      setAmount(transaction.amount); setOccurredAt(localTime(transaction.occurredAt)); setMemo(transaction.memo ?? ""); pending.current = null;
    } catch (cause) { if (alive.current) setError(cause instanceof Error ? cause.message : "거래를 불러오지 못했습니다."); }
    finally { if (alive.current) setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accountId || !validAmount(amount)) { setError("금액은 0 초과, 정수 17자리·소수 2자리까지 입력해 주세요."); return; }
    const date = new Date(occurredAt);
    if (Number.isNaN(date.getTime())) { setError("거래 일시를 확인해 주세요."); return; }
    const common = { amount, occurredAt: date.toISOString(), memo };
    const body = mode === "transaction" ? { ...common, type, ...(editing ? { version: editing.version } : {}) }
      : transferEditing ? { ...common, outgoingVersion: transferEditing.outgoing.version, incomingVersion: transferEditing.incoming.version }
      : { ...common, fromAccountId: accountId, toAccountId: destination };
    const fingerprint = JSON.stringify([mode, accountId, editing?.id, transferEditing?.transferId, body]);
    if (pending.current?.fingerprint !== fingerprint) pending.current = { fingerprint, key: crypto.randomUUID() };
    const key = pending.current.key;
    setBusy(true); setError("");
    try {
      if (mode === "transaction") {
        if (editing) await assetApi.updateTransaction(accountId, editing.id, { ...common, type, version: editing.version }, key);
        else await assetApi.createTransaction(accountId, { ...common, type }, key);
      } else if (transferEditing) {
        await assetApi.updateTransfer(transferEditing.transferId, { ...common, outgoingVersion: transferEditing.outgoing.version, incomingVersion: transferEditing.incoming.version }, key);
      } else await assetApi.transfer({ ...common, fromAccountId: accountId, toAccountId: destination }, key);
      if (!alive.current) return;
      setMode(null); setNotice("거래를 저장했습니다."); setLoading(true); setRevision(value => value + 1);
      await onChanged();
    } catch (cause) { if (alive.current) setError(cause instanceof Error ? cause.message : "저장에 실패했습니다. 같은 입력으로 재시도할 수 있습니다."); }
    finally { if (alive.current) setBusy(false); }
  }
  const income = summary ? minor(summary.income) : 0n, expense = summary ? minor(summary.expense) : 0n;
  const largest = income > expense ? income : expense;
  const percentage = (value: bigint) => largest === 0n ? 0 : Number(value * 100n / largest);
  return <>
    <section className="panel ledger-panel" id="analysis"><div className="panel-heading"><div><h2>월별 자금 흐름</h2><p>수입·지출만 집계 · 이체 제외 · 한국 시간 기준</p></div><label>조회 월<input type="month" aria-label="요약 조회 월" value={month} onChange={event => { setMonth(event.target.value); setLoading(true); }}/></label></div>
      <div className="cashflow-grid"><div><span>수입</span><strong className="income">{loading || !summary ? "—" : formatMoney(summary.income)}</strong><div className="flow-track"><div className="income-bar" style={{ width: `${percentage(income)}%` }}/></div></div><div><span>지출</span><strong className="expense">{loading || !summary ? "—" : formatMoney(summary.expense)}</strong><div className="flow-track"><div className="expense-bar" style={{ width: `${percentage(expense)}%` }}/></div></div><div><span>순수입</span><strong>{loading || !summary ? "—" : formatMoney(summary.net)}</strong><p>수입에서 지출을 뺀 금액</p></div></div>
    </section>
    <section className="panel ledger-panel" id="transactions"><div className="panel-heading"><div><h2>거래 내역</h2><p>계좌별 수입·지출과 이체를 관리하세요</p></div><div className="ledger-actions"><button className="outline-button" disabled={!accountId || busy} onClick={() => open("transaction")}>거래 등록</button><button className="primary-button" disabled={eligible.length < 2 || busy} onClick={() => open("transfer")}>계좌 이체</button></div></div>
      <div className="ledger-toolbar"><label>계좌<select value={accountId ?? ""} disabled={busy || mode !== null} onChange={event => { setSelection(Number(event.target.value)); setPage(0); setLoading(true); }}><option value="" disabled>KRW 계좌 선택</option>{eligible.map(account => <option value={account.id} key={account.id}>{account.name} · {formatMoney(account.balance)}</option>)}</select></label><button className="outline-button" disabled={busy} onClick={() => { setLoading(true); setRevision(value => value + 1); }}>새로고침</button></div>
      {notice && <p className="ledger-message" role="status">{notice}</p>}
      {error && !mode && <div className="error-banner" role="alert">{error}</div>}
      {loading ? <p className="empty-state">거래를 불러오는 중...</p> : !accountId ? <p className="empty-state">KRW 계좌를 추가하면 거래를 기록할 수 있습니다.</p> : !result ? <p className="empty-state">거래를 불러오지 못했습니다. 새로고침해 주세요.</p> : result.content.length === 0 ? <p className="empty-state">아직 거래가 없습니다. 첫 수입 또는 지출을 기록해 보세요.</p> : <div className="ledger-table-wrap"><table className="ledger-table"><thead><tr><th>발생 일시</th><th>유형</th><th>메모</th><th>금액</th><th>관리</th></tr></thead><tbody>{result.content.map(transaction => <tr key={transaction.id}><td>{new Date(transaction.occurredAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short" })}</td><td><span className={`transaction-badge ${transaction.type === "INCOME" || transaction.type === "TRANSFER_IN" ? "income" : "expense"}`}>{labels[transaction.type]}</span></td><td>{transaction.memo || "—"}</td><td className="amount-cell">{formatMoney(transaction.amount)}</td><td><button className="outline-button" disabled={busy} onClick={() => void edit(transaction)}>수정</button></td></tr>)}</tbody></table></div>}
      {result && <div className="panel-footer"><span>총 {result.totalElements}건 · {result.totalPages ? page + 1 : 0} / {result.totalPages} 페이지</span><div className="ledger-actions"><button className="outline-button" disabled={page === 0 || loading} onClick={() => { setPage(value => value - 1); setLoading(true); }}>이전</button><button className="outline-button" disabled={page + 1 >= result.totalPages || loading} onClick={() => { setPage(value => value + 1); setLoading(true); }}>다음</button></div></div>}
    </section>
    {mode && <ModalFrame labelledBy="ledger-title" busy={busy} onClose={() => { setMode(null); setError(""); }}><div className="modal-heading"><h2 id="ledger-title">{mode === "transfer" ? transferEditing ? "이체 수정" : "계좌 이체" : editing ? "거래 수정" : "거래 등록"}</h2><button className="icon-button" aria-label="닫기" disabled={busy} onClick={() => { setMode(null); setError(""); }}>×</button></div><form className="modal-form" onSubmit={save}><fieldset className="form-fields" disabled={busy}>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {mode === "transaction" ? <label>거래 유형<select value={type} onChange={event => setType(event.target.value as "INCOME" | "EXPENSE")}><option value="EXPENSE">지출</option><option value="INCOME">수입</option></select></label> : transferEditing ? <p>이체 계좌는 변경할 수 없습니다. 금액·일시·메모를 함께 수정합니다.</p> : <><p>출금 계좌: {account?.name}</p><label>입금 계좌<select required value={destination || ""} onChange={event => setDestination(Number(event.target.value))}><option value="" disabled>입금 계좌 선택</option>{eligible.filter(item => item.id !== accountId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></>}
      <label>금액 (KRW)<input inputMode="decimal" placeholder="0.00" value={amount} onChange={event => setAmount(event.target.value)} required maxLength={20}/></label><label>발생 일시 (현재 기기 시간)<input type="datetime-local" value={occurredAt} onChange={event => setOccurredAt(event.target.value)} required/></label><label>메모<input value={memo} maxLength={500} onChange={event => setMemo(event.target.value)}/></label><p className="muted">잔액이 부족하면 저장할 수 없습니다. 이체는 두 계좌에 함께 반영됩니다.</p><div className="modal-actions"><button type="button" className="outline-button" onClick={() => { setMode(null); setError(""); }}>취소</button><button className="primary-button" type="submit">{busy ? "저장 중..." : "저장"}</button></div>
    </fieldset></form></ModalFrame>}
  </>;
}
