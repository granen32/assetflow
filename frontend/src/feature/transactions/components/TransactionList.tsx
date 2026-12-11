"use client";
import TransactionTable from "./TransactionTable";
import QueryFeedback from "@/core/components/QueryFeedback";
import { formatMoney } from "@/core/utils/money";
import type { useTransactionWorkspace } from "../controller/use-transaction-workspace";
type TransactionListProps = Pick<ReturnType<typeof useTransactionWorkspace>, "eligible" | "setSelection" | "accountId" | "page" | "setPage" | "result" | "loading" | "error" | "notice" | "mode" | "busy" | "open" | "edit"> & { fetching: boolean; queryError: Error | null; onRefresh: () => void; onRetry: () => void };
export default function TransactionList({
  eligible,
  setSelection,
  accountId,
  page,
  setPage,
  fetching, queryError, onRefresh, onRetry,
  result,
  loading,
  error,
  notice,
  mode,
  busy,
  open,
  edit
}: TransactionListProps) {
  return (<section className="panel ledger-panel" id="transactions">
    <div className="panel-heading">
      <div>
        <h2>거래 내역</h2>
        <p>계좌별 수입·지출과 이체를 관리하세요</p>
      </div>
      <div className="ledger-actions">
        <button className="outline-button" disabled={!accountId || busy || loading} onClick={() => open("transaction")}>거래 등록</button>
        <button className="primary-button" disabled={eligible.length < 2 || busy || loading} onClick={() => open("transfer")}>계좌 이체</button>
      </div>
    </div>
    <div className="ledger-toolbar">
      <label>계좌<select value={accountId ?? ""} disabled={busy || mode !== null} onChange={event => { setSelection(Number(event.target.value)); setPage(0); }}>
        <option value="" disabled>KRW 계좌 선택</option>{eligible.map(account => <option value={account.id} key={account.id}>{account.name} · {formatMoney(account.balance)}</option>)}</select>
      </label>
      <button className="outline-button" disabled={busy || fetching} onClick={onRefresh}>새로고침</button>
    </div>
    <QueryFeedback error={queryError} onRetry={onRetry} />{fetching && !loading && <QueryFeedback pending label="최신 거래를 확인하고 있습니다." />}{notice && <p className="ledger-message" role="status">{notice}</p>}
    {error && !mode && <div className="error-banner" role="alert">{error}</div>}
    {loading ? <p className="empty-state">거래를 불러오는 중...</p> : !accountId ? <p className="empty-state">KRW 계좌를 추가하면 거래를 기록할 수 있습니다.</p> : !result ? <p className="empty-state">거래를 불러오지 못했습니다. 새로고침해 주세요.</p> : result.content.length === 0 ? <p className="empty-state">아직 거래가 없습니다. 첫 수입 또는 지출을 기록해 보세요.</p> : <TransactionTable transactions={result.content} busy={busy} onEdit={edit} />}
    {result && <div className="panel-footer">
      <span>총 {result.totalElements}건 · {result.totalPages ? page + 1 : 0} / {result.totalPages} 페이지</span>
      <div className="ledger-actions">
        <button className="outline-button" disabled={page === 0 || loading} onClick={() => { setPage(value => value - 1); }}>이전</button>
        <button className="outline-button" disabled={page + 1 >= result.totalPages || loading} onClick={() => { setPage(value => value + 1); }}>다음</button>
      </div>
    </div>}
  </section>);
}
