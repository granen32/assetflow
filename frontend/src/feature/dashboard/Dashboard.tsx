"use client";
import { X } from "lucide-react";
import ProfileEditor from "@/feature/auth/components/ProfileEditor";
import PasswordChangeModal from "@/feature/auth/components/PasswordChangeModal";
import QueryFeedback from "@/core/components/QueryFeedback";
import TransactionWorkspace from "@/feature/transactions/TransactionWorkspace";
import { useDashboard } from "./controller/use-dashboard";
import DashboardSidebar from "./components/DashboardSidebar";
import DashboardHeader from "./components/DashboardHeader";
import DashboardHeading from "./components/DashboardHeading";
import DemoBanner from "./components/DemoBanner";
import AssetSummary from "./components/AssetSummary";
import AccountsPanel from "./components/AccountsPanel";
import GettingStarted from "./components/GettingStarted";
import DashboardFormDialog from "./components/DashboardFormDialog";
export default function Dashboard() {
  const dashboard = useDashboard();
  return (<div className="app-shell">
    <DashboardSidebar member={dashboard.member} />

    <div className="main-area" id="dashboard">
      <DashboardHeader
        openLogin={dashboard.openLogin}
        openProfile={dashboard.openProfile}
        member={dashboard.member}
        nickname={dashboard.nickname}
        sessionLoading={dashboard.sessionLoading}
        saving={dashboard.saving}
        setChangingPassword={dashboard.setChangingPassword}
        logout={dashboard.logout}
      />
      <main className="content" aria-busy={dashboard.sessionLoading || dashboard.loading}>
        <DashboardHeading
          memberId={dashboard.memberId}
          nickname={dashboard.nickname}
          sessionLoading={dashboard.sessionLoading}
          saving={dashboard.saving}
          openAccount={dashboard.openAccount}
          sessionError={dashboard.sessionError}
        />

        <DemoBanner
          member={dashboard.member}
          sessionLoading={dashboard.sessionLoading}
          saving={dashboard.saving}
          startDemo={dashboard.startDemo}
          sessionError={dashboard.sessionError}
        />
        <QueryFeedback error={dashboard.sessionError} onRetry={dashboard.retrySession} />{dashboard.notice && <p className="ledger-message" role="status">{dashboard.notice}</p>}{dashboard.refreshing && !dashboard.loading && <QueryFeedback pending label="최신 잔액을 확인하고 있습니다." />}
        {dashboard.error && !dashboard.modal && <div className="error-banner" role="alert">{dashboard.error}<button onClick={() => dashboard.setError("")} aria-label="오류 닫기">
          <X size={16} />
        </button>
        </div>}

        <AssetSummary
          sessionLoading={dashboard.sessionLoading}
          accounts={dashboard.accounts}
          loading={dashboard.loading}
          accountLoadFailed={dashboard.accountLoadFailed}
          total={dashboard.total}
          savings={dashboard.savings}
        />

        <div className="section-grid">
          <AccountsPanel
            openLogin={dashboard.openLogin}
            openRename={dashboard.openRename}
            memberId={dashboard.memberId}
            sessionLoading={dashboard.sessionLoading}
            accounts={dashboard.accounts}
            loading={dashboard.loading}
            accountLoadFailed={dashboard.accountLoadFailed}
            saving={dashboard.saving}
            openAccount={dashboard.openAccount}
            accountError={dashboard.accountError}
            refreshing={dashboard.refreshing}
            loadAccounts={dashboard.loadAccounts}
          />

          <GettingStarted />
        </div>
        {dashboard.member && !dashboard.accountLoadFailed && <TransactionWorkspace key={dashboard.member.id} memberId={dashboard.member.id} accounts={dashboard.accounts} />}
        <div className="footer-note">가상 데이터로 체험하는 개인 자산 관리 <span>·</span> AssetFlow</div>
      </main>
    </div>

    {dashboard.changingPassword && dashboard.member && <PasswordChangeModal onClose={() => dashboard.setChangingPassword(false)} onChanged={dashboard.passwordChanged} />}
    {dashboard.editingProfile && dashboard.member && <ProfileEditor member={dashboard.member} onClose={() => dashboard.setEditingProfile(false)} onSave={dashboard.saveNickname} />}
    <DashboardFormDialog
      closeModal={dashboard.closeModal}
      switchAuthMode={dashboard.switchAuthMode}
      saving={dashboard.saving}
      error={dashboard.error}
      modal={dashboard.modal}
      selectedAccount={dashboard.selectedAccount}
      email={dashboard.email}
      setEmail={dashboard.setEmail}
      memberName={dashboard.memberName}
      setMemberName={dashboard.setMemberName}
      password={dashboard.password}
      setPassword={dashboard.setPassword}
      accountName={dashboard.accountName}
      setAccountName={dashboard.setAccountName}
      accountType={dashboard.accountType}
      setAccountType={dashboard.setAccountType}
      balance={dashboard.balance}
      setBalance={dashboard.setBalance}
      submitMember={dashboard.submitMember}
      submitAccount={dashboard.submitAccount}
    />
  </div>);
}
