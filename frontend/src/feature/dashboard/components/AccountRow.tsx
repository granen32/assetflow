"use client";

import { CreditCard, Wallet } from "lucide-react";
import type { Account, AccountType } from "@/feature/accounts/types";
import { formatMoney } from "@/core/utils/money";

const labels: Record<AccountType, string> = { CHECKING: "입출금", SAVINGS: "저축", CASH: "현금" };
const colors = ["purple", "orange", "blue", "green"];

type AccountRowProps = {
  account: Account;
  index: number;
  busy: boolean;
  onRename: (account: Account) => void;
};

export default function AccountRow({ account, index, busy, onRename }: AccountRowProps) {
  return <div className="account-row">
    <div className={`account-avatar ${colors[index % colors.length]}`}><Wallet size={20} /></div>
    <div className="account-info"><strong>{account.name}</strong><span>{labels[account.type]} · {account.currency}</span></div>
    <strong className="account-amount">{formatMoney(account.balance, account.currency)}</strong>
    <button
      className="icon-button"
      disabled={busy}
      aria-label={`${account.name} 이름 변경`}
      title="계좌 이름 변경"
      onClick={() => onRename(account)}
    ><CreditCard size={16} /></button>
  </div>;
}
