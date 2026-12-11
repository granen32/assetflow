"use client";

import type { Transaction } from "../types";
import TransactionRow from "./TransactionRow";

export type TransactionTableProps = {
  transactions: Transaction[];
  busy: boolean;
  onEdit: (transaction: Transaction) => Promise<void>;
};

export default function TransactionTable({ transactions, busy, onEdit }: TransactionTableProps) {
  return <div className="ledger-table-wrap">
    <table className="ledger-table">
      <thead><tr><th>발생 일시</th><th>유형</th><th>메모</th><th>금액</th><th>관리</th></tr></thead>
      <tbody>{transactions.map(transaction => <TransactionRow key={transaction.id} transaction={transaction} busy={busy} onEdit={onEdit} />)}</tbody>
    </table>
  </div>;
}
