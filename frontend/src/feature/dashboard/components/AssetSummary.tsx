"use client";
import { ArrowUpRight, CreditCard, Wallet } from "lucide-react";
import { formatMoney as money } from "@/core/utils/money";
import type { useDashboard } from "../controller/use-dashboard";
type AssetSummaryProps = Pick<ReturnType<typeof useDashboard>, "sessionLoading" | "accounts" | "loading" | "accountLoadFailed" | "total" | "savings">;
export default function AssetSummary({ sessionLoading, accounts, loading, accountLoadFailed, total, savings }: AssetSummaryProps) {
  return (<section className="summary-grid" aria-label="자산 요약">
    <div className="stat-card main-stat">
      <div className="stat-head">
        <span>총 보유 자산 (KRW)</span>
        <span className="stat-icon purple">
          <Wallet size={20} />
        </span>
      </div>
      <strong>{sessionLoading || loading || accountLoadFailed ? "—" : money(total)}</strong>
      <div className="stat-foot">
        <span className="stat-tag">현재 기준</span> 원화 계좌 합계 · 외화 제외</div>
    </div>
    <div className="stat-card">
      <div className="stat-head">
        <span>저축 계좌 잔액 (KRW)</span>
        <span className="stat-icon orange">
          <ArrowUpRight size={20} />
        </span>
      </div>
      <strong>{sessionLoading || loading || accountLoadFailed ? "—" : money(savings)}</strong>
      <div className="stat-foot">원화 저축 계좌에 등록된 자산</div>
    </div>
    <div className="stat-card">
      <div className="stat-head">
        <span>등록된 계좌</span>
        <span className="stat-icon blue">
          <CreditCard size={20} />
        </span>
      </div>
      <strong>{accounts.length}<span className="unit">개</span>
      </strong>
      <div className="stat-foot">입출금 · 저축 · 현금</div>
    </div>
  </section>);
}
