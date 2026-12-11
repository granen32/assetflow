"use client";
import AuthFormFields from "./AuthFormFields";
import AccountFormFields from "./AccountFormFields";
import { X } from "lucide-react";

import ModalFrame from "@/core/components/ModalFrame";

import type { useDashboard } from "../controller/use-dashboard";
type DashboardFormDialogProps = Pick<ReturnType<typeof useDashboard>, "closeModal" | "switchAuthMode" | "saving" | "error" | "modal" | "selectedAccount" | "email" | "setEmail" | "memberName" | "setMemberName" | "password" | "setPassword" | "accountName" | "setAccountName" | "accountType" | "setAccountType" | "balance" | "setBalance" | "submitMember" | "submitAccount">;
export default function DashboardFormDialog({
  closeModal,
  switchAuthMode,
  saving,
  error,
  modal,
  selectedAccount,
  email,
  setEmail,
  memberName,
  setMemberName,
  password,
  setPassword,
  accountName,
  setAccountName,
  accountType,
  setAccountType,
  balance,
  setBalance,
  submitMember,
  submitAccount
}: DashboardFormDialogProps) {
  return (modal && <ModalFrame
    key={modal}
    labelledBy="modal-title"
    busy={saving}
    onClose={closeModal}
  >
    <div className="modal-heading">
      <div>
        <h2 id="modal-title">{modal === "login" ? "로그인" : modal === "register" ? "회원가입" : modal === "rename" ? "계좌 이름 변경" : "새 계좌 추가"}</h2>
        <p>{modal === "account" || modal === "rename" ? "계좌의 기본 정보를 입력해 주세요." : "이메일과 비밀번호로 내 자산을 관리하세요."}</p>
      </div>
      <button
        className="icon-button"
        disabled={saving}
        onClick={closeModal}
        aria-label="닫기"
      >
        <X size={20} />
      </button>
    </div>
    <form onSubmit={modal === "account" || modal === "rename" ? submitAccount : submitMember} className="modal-form">
      <fieldset disabled={saving} className="form-fields">
        {error && <div className="error-banner" role="alert">{error}</div>}
        {modal === "login" || modal === "register" ? <AuthFormFields
          switchAuthMode={switchAuthMode}
          modal={modal}
          email={email}
          setEmail={setEmail}
          memberName={memberName}
          setMemberName={setMemberName}
          password={password}
          setPassword={setPassword}
        /> : <AccountFormFields
          modal={modal}
          selectedAccount={selectedAccount}
          accountName={accountName}
          setAccountName={setAccountName}
          accountType={accountType}
          setAccountType={setAccountType}
          balance={balance}
          setBalance={setBalance}
        />}
        <div className="modal-actions">
          <button type="button" className="outline-button" onClick={closeModal}>취소</button>
          <button className="primary-button" type="submit">{saving ? "저장 중..." : modal === "login" ? "로그인" : modal === "register" ? "가입하기" : modal === "rename" ? "이름 저장" : "계좌 등록"}</button>
        </div>
      </fieldset>
    </form>
  </ModalFrame>);
}
