"use client";
import AccountRow from "./AccountRow";
import { CircleHelp, CreditCard, Plus, RefreshCw, Wallet } from "lucide-react";

import QueryFeedback from "@/core/components/QueryFeedback";

import type { useDashboard } from "../controller/use-dashboard";
type AccountsPanelProps = Pick<ReturnType<typeof useDashboard>, "openLogin" | "openRename" | "memberId" | "sessionLoading" | "accounts" | "loading" | "accountLoadFailed" | "saving" | "openAccount" | "accountError" | "refreshing" | "loadAccounts">;
export default function AccountsPanel({
  openLogin,
  openRename,
  memberId,
  sessionLoading,
  accounts,
  loading,
  accountLoadFailed,
  saving,
  openAccount,
  accountError,
  refreshing,
  loadAccounts
}: AccountsPanelProps) {
  return (<section className="panel accounts-panel" id="accounts">
    <div className="panel-heading">
      <div>
        <h2>내 계좌</h2>
        <p>연결된 자산을 한곳에서 관리하세요</p>
      </div>
      <button
        className="icon-button"
        title="새로고침"
        disabled={memberId === null || refreshing}
        onClick={() => memberId !== null && void loadAccounts()}
      >
        <RefreshCw size={17} className={refreshing ? "spin" : ""} />
      </button>
    </div>
    {accountError && !accountLoadFailed && <QueryFeedback error={accountError} onRetry={loadAccounts} />}
    {sessionLoading ? <div className="empty-state">
      <RefreshCw className="spin" size={23} />
      <p>로그인 상태를 확인하는 중...</p>
    </div>
      : memberId === null ? <div className="empty-state">
        <div className="empty-icon">
          <Wallet size={25} />
        </div>
        <h3>로그인하고 자산을 관리하세요</h3>
        <p>회원가입 후 나만의 계좌를 등록하고<br />자산 현황을 확인할 수 있어요.</p>
        <button className="outline-button" onClick={openLogin}>로그인</button>
      </div>
        : loading ? <div className="empty-state">
          <RefreshCw className="spin" size={23} />
          <p>계좌 정보를 불러오는 중...</p>
        </div>
          : accountLoadFailed ? <div className="empty-state">
            <CircleHelp size={25} />
            <h3>계좌를 불러오지 못했습니다</h3>
            <p>{accountError?.message ?? "연결 상태를 확인한 뒤 다시 시도해 주세요."}</p>
            <button className="outline-button" onClick={() => void loadAccounts()}>다시 시도</button>
          </div>
            : accounts.length === 0 ? <div className="empty-state">
              <div className="empty-icon">
                <CreditCard size={25} />
              </div>
              <h3>아직 등록된 계좌가 없어요</h3>
              <p>첫 번째 계좌를 추가해 보세요.</p>
              <button className="outline-button" onClick={openAccount}>계좌 추가하기</button>
            </div>
              : <div className="account-list">{accounts.map((account, index) => <AccountRow
                key={account.id}
                account={account}
                index={index}
                busy={saving}
                onRename={openRename}
              />)}</div>}
    <div className="panel-footer">
      <span>{accounts.length}개의 계좌</span>
      <button disabled={memberId === null || saving} onClick={openAccount}>계좌 추가 <Plus size={15} />
      </button>
    </div>
  </section>);
}
