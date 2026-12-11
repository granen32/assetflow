"use client";
import "./ledger.css";
import { useTransactionWorkspace, type TransactionWorkspaceProps } from "@/feature/transactions/controller/use-transaction-workspace";
import MonthlyCashflow from "./components/MonthlyCashflow";
import TransactionList from "./components/TransactionList";
import TransactionEditorDialog from "./components/TransactionEditorDialog";
export default function TransactionWorkspace(props: TransactionWorkspaceProps) {
  const workspace = useTransactionWorkspace(props);
  return <>
    <MonthlyCashflow
      month={workspace.month}
      setMonth={workspace.setMonth}
      pending={workspace.ledger.summary.isFetching}
      queryError={workspace.ledger.summary.error}
      onRetry={() => { void workspace.ledger.summary.refetch(); }}
      summary={workspace.summary}
      income={workspace.income}
      expense={workspace.expense}
      percentage={workspace.percentage}
    />
    <TransactionList
      eligible={workspace.eligible}
      setSelection={workspace.setSelection}
      accountId={workspace.accountId}
      page={workspace.page}
      setPage={workspace.setPage}
      fetching={workspace.ledger.rows.isFetching}
      queryError={workspace.ledger.rows.error}
      onRefresh={workspace.ledger.refresh}
      onRetry={() => { void workspace.ledger.rows.refetch(); }}
      result={workspace.result}
      loading={workspace.loading}
      error={workspace.error}
      notice={workspace.notice}
      mode={workspace.mode}
      busy={workspace.busy}
      open={workspace.open}
      edit={workspace.edit}
    />
    <TransactionEditorDialog
      eligible={workspace.eligible}
      account={workspace.account}
      accountId={workspace.accountId}
      error={workspace.error}
      setError={workspace.setError}
      mode={workspace.mode}
      setMode={workspace.setMode}
      editing={workspace.editing}
      transferEditing={workspace.transferEditing}
      type={workspace.type}
      setType={workspace.setType}
      amount={workspace.amount}
      setAmount={workspace.setAmount}
      occurredAt={workspace.occurredAt}
      setOccurredAt={workspace.setOccurredAt}
      memo={workspace.memo}
      setMemo={workspace.setMemo}
      destination={workspace.destination}
      setDestination={workspace.setDestination}
      busy={workspace.busy}
      save={workspace.save}
    />
  </>;
}
