"use client";
import { ChevronDown } from "lucide-react";
import type { AccountType } from "@/feature/accounts/types";
import { formatMoney as money } from "@/core/utils/money";
import type { useDashboard } from "../controller/use-dashboard";
const accountLabels: Record<AccountType, string> = { CHECKING: "입출금", SAVINGS: "저축", CASH: "현금" };
type AccountFormFieldsProps = Pick<ReturnType<typeof useDashboard>, "modal" | "selectedAccount" | "accountName" | "setAccountName" | "accountType" | "setAccountType" | "balance" | "setBalance">;
export default function AccountFormFields({
  modal,
  selectedAccount,
  accountName,
  setAccountName,
  accountType,
  setAccountType,
  balance,
  setBalance
}: AccountFormFieldsProps) {
  return (<>
    <label>계좌 이름<input
      value={accountName}
      onChange={e => setAccountName(e.target.value)}
      placeholder="예: 주거래 입출금"
      maxLength={100}
      required
    />
    </label>
    {modal === "rename" && selectedAccount ? <p className="account-detail">{accountLabels[selectedAccount.type]} · {selectedAccount.currency} · {money(selectedAccount.balance, selectedAccount.currency)}<br />계좌 유형과 초기 잔액은 변경할 수 없습니다.</p> : <>
      <label>계좌 유형<div className="select-wrap">
        <select value={accountType} onChange={e => setAccountType(e.target.value as AccountType)}>
          <option value="CHECKING">입출금</option>
          <option value="SAVINGS">저축</option>
          <option value="CASH">현금</option>
        </select>
        <ChevronDown size={16} />
      </div>
      </label>
      <label>초기 잔액 (원)<input
        type="number"
        min="0"
        step="0.01"
        value={balance}
        onChange={e => setBalance(e.target.value)}
        placeholder="0"
        required
      />
      </label>
    </>}
  </>);
}
