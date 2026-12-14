"use client";

import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react";
import QueryFeedback from "@/core/components/QueryFeedback";
import { decimal, formatMoney, minor } from "@/core/utils/money";
import { useCashflow } from "../controller/use-cashflow";
import type { CashflowTrend } from "../types";
import "./cashflow.css";

type Props = {
  month: string;
  setMonth: (value: string) => void;
  summary?: CashflowTrend;
  pending: boolean;
  queryError: Error | null;
  onRetry: () => void;
};

const metrics = [
  { key: "income", label: "수입", icon: ArrowDownRight },
  { key: "expense", label: "지출", icon: ArrowUpRight },
  { key: "net", label: "순수입", icon: Wallet },
] as const;

function monthLabel(value: string) {
  return `${value.slice(0, 4)}년 ${Number(value.slice(5))}월`;
}

function comparison(value: string, previous: string) {
  const difference = minor(value) - minor(previous);
  if (difference === 0n) return "전월과 동일";
  const amount = formatMoney(decimal(difference < 0n ? -difference : difference));
  return `전월보다 ${amount} ${difference > 0n ? "증가" : "감소"}`;
}

export default function MonthlyCashflow({ month, setMonth, pending, queryError, onRetry, summary }: Props) {
  const { months, current, previous, period, changePeriod, select, height, empty } = useCashflow(summary);
  return (
    <section className="panel ledger-panel" id="analysis" aria-labelledby="flow-heading">
      <div className="panel-heading">
        <div>
          <h2 id="flow-heading">월별 자금 흐름</h2>
          <p>전체 원화 계좌 · 이체 제외 · 한국 시간 기준</p>
        </div>
        <div className="trend-controls">
          <div role="group" aria-label="조회 기간">
            {([6, 12] as const).map(value => (
              <button key={value} type="button" aria-pressed={period === value}
                onClick={() => changePeriod(value)}>{value}개월</button>
            ))}
          </div>
          <label>마지막 달
            <input type="month" required min="0002-01" max="9999-12" aria-label="요약 조회 월" value={month}
              onChange={event => {
                if (event.target.value && event.target.validity.valid) {
                  select(undefined);
                  setMonth(event.target.value);
                }
              }} />
          </label>
        </div>
      </div>
      <QueryFeedback pending={pending} label="월별 자금 흐름을 확인하고 있습니다." />
      <QueryFeedback error={queryError} onRetry={onRetry} />
      {summary && current && previous && (
        <div className="trend" aria-busy={pending}>
          <div className="trend-caption">
            <span>{monthLabel(months[0].month)} – {monthLabel(month)}</span>
            <span className="trend-key"><span>수입</span><span>지출</span></span>
          </div>
          {empty ? (
            <p className="trend-empty">이 기간에 기록한 수입과 지출이 없습니다. 마지막 달을 바꾸거나 거래를 추가하세요.</p>
          ) : (
            <div className="trend-chart" role="group" aria-label="월별 수입과 지출. 월을 선택하면 상세 금액이 표시됩니다.">
              {months.map(row => (
                <button type="button" key={row.month} aria-pressed={row.month === current.month}
                  onClick={() => select(row.month)}
                  aria-label={`${monthLabel(row.month)} 수입 ${formatMoney(row.income)} 지출 ${formatMoney(row.expense)}`}>
                  <span className="trend-bars" aria-hidden="true">
                    {(["income", "expense"] as const).map(kind => (
                      <span key={kind} className={kind + "-bar"}
                        style={{ height: height(row[kind]), minHeight: minor(row[kind]) > 0n ? 3 : 0 }} />
                    ))}
                  </span>
                  <span>{Number(row.month.slice(5))}<span className="trend-unit">월</span></span>
                </button>
              ))}
            </div>
          )}
          <div aria-live="polite">
            <div className="trend-detail">
              <strong>{monthLabel(current.month)}</strong>
              {!empty && <span>그래프에서 비교할 달을 선택하세요</span>}
            </div>
            <div className="cashflow-grid">
              {metrics.map(({ key, label, icon: Icon }) => (
                <div key={key}>
                  <span><Icon size={15} aria-hidden="true" />{label}</span>
                  <strong className={key}>{formatMoney(current[key])}</strong>
                  <p>{comparison(current[key], previous[key])}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
