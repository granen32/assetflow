"use client";
import QueryFeedback from "@/core/components/QueryFeedback";
import { formatMoney } from "@/core/utils/money";
import type { useTransactionWorkspace } from "../controller/use-transaction-workspace";
type MonthlyCashflowProps = Pick<ReturnType<typeof useTransactionWorkspace>, "month" | "setMonth" | "summary" | "income" | "expense" | "percentage"> & { pending: boolean; queryError: Error | null; onRetry: () => void };
export default function MonthlyCashflow({ month, setMonth, pending, queryError, onRetry, summary, income, expense, percentage }: MonthlyCashflowProps) {
  return (<section className="panel ledger-panel" id="analysis">
    <div className="panel-heading">
      <div>
        <h2>월별 자금 흐름</h2>
        <p>수입·지출만 집계 · 이체 제외 · 한국 시간 기준</p>
      </div>
      <label>조회 월<input
        type="month"
        required
        aria-label="요약 조회 월"
        value={month}
        onChange={event => {
          if (event.target.value)
            setMonth(event.target.value);
        }}
      />
      </label>
    </div>
    <QueryFeedback pending={pending} label="월별 요약을 확인하고 있습니다." />
    <QueryFeedback error={queryError} onRetry={onRetry} />
    <div className="cashflow-grid">
      <div>
        <span>수입</span>
        <strong className="income">{!summary ? "—" : formatMoney(summary.income)}</strong>
        <div className="flow-track">
          <div className="income-bar" style={{ width: `${percentage(income)}%` }} />
        </div>
      </div>
      <div>
        <span>지출</span>
        <strong className="expense">{!summary ? "—" : formatMoney(summary.expense)}</strong>
        <div className="flow-track">
          <div className="expense-bar" style={{ width: `${percentage(expense)}%` }} />
        </div>
      </div>
      <div>
        <span>순수입</span>
        <strong>{!summary ? "—" : formatMoney(summary.net)}</strong>
        <p>수입에서 지출을 뺀 금액</p>
      </div>
    </div>
  </section>);
}
