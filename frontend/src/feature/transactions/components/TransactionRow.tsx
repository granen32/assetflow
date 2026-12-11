"use client";

import type { Transaction } from "../types";
import { formatMoney } from "@/core/utils/money";

const labels = { INCOME: "수입", EXPENSE: "지출", TRANSFER_IN: "이체 입금", TRANSFER_OUT: "이체 출금" };

type TransactionRowProps = {
  transaction: Transaction;
  busy: boolean;
  onEdit: (transaction: Transaction) => Promise<void>;
};

export default function TransactionRow({ transaction, busy, onEdit }: TransactionRowProps) {
  return <tr>
    <td>{new Date(transaction.occurredAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short" })}</td>
    <td><span className={`transaction-badge ${transaction.type === "INCOME" || transaction.type === "TRANSFER_IN" ? "income" : "expense"}`}>{labels[transaction.type]}</span></td>
    <td>{transaction.memo || "—"}</td>
    <td className="amount-cell">{formatMoney(transaction.amount)}</td>
    <td><button className="outline-button" disabled={busy} onClick={() => void onEdit(transaction)}>수정</button></td>
  </tr>;
}
