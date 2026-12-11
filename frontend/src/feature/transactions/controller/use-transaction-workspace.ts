"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { Account } from "@/feature/accounts/types";
import type { Transaction, Transfer } from "@/feature/transactions/types";
import { useLedger } from "./queries";
import { minor, validAmount } from "@/core/utils/money";

export type TransactionWorkspaceProps = { accounts: Account[]; memberId: number };

function localTime(iso = new Date().toISOString()) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function useTransactionWorkspace({ accounts, memberId }: TransactionWorkspaceProps) {
  const eligible = accounts.filter(account => account.currency === "KRW");
  const [selection, setSelection] = useState(eligible[0]?.id ?? 0);
  const account = eligible.find(account => account.id === selection) ?? eligible[0];
  const accountId = account?.id;
  const [page, setPage] = useState(0);
  const [month, setMonth] = useState(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).format(new Date()));
  const ledger = useLedger(memberId, accountId, page, month);
  const result = ledger.rows.data;
  const summary = ledger.summary.data;
  const loading = accountId !== undefined && ledger.rows.isPending;
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"transaction" | "transfer" | null>(null);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [transferEditing, setTransferEditing] = useState<Transfer | null>(null);
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [amount, setAmount] = useState("");
  const [occurredAt, setOccurredAt] = useState(localTime());
  const [memo, setMemo] = useState("");
  const [destination, setDestination] = useState(0);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const sending = useRef(false);
  const pending = useRef<{ fingerprint: string; key: string } | null>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  function open(mode: "transaction" | "transfer") {
    setEditing(null); setTransferEditing(null); setType("EXPENSE"); setAmount(""); setOccurredAt(localTime()); setMemo("");
    setDestination(eligible.find(item => item.id !== accountId)?.id ?? 0); setError(""); setNotice(""); pending.current = null; setMode(mode);
  }
  async function edit(transaction: Transaction) {
    if (sending.current) return;
    sending.current = true;
    setError(""); setBusy(true);
    try {
      if (transaction.transferId) {
        const pair = await ledger.transfer.mutateAsync(transaction.transferId);
        if (!alive.current) return;
        setTransferEditing(pair); setEditing(null); setMode("transfer");
      } else {
        setEditing(transaction); setTransferEditing(null); setType(transaction.type === "INCOME" ? "INCOME" : "EXPENSE"); setMode("transaction");
      }
      setAmount(transaction.amount); setOccurredAt(localTime(transaction.occurredAt)); setMemo(transaction.memo ?? ""); pending.current = null;
    } catch (cause) { if (alive.current) setError(cause instanceof Error ? cause.message : "거래를 불러오지 못했습니다."); }
    finally { sending.current = false; if (alive.current) setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    if (!accountId || !validAmount(amount)) { setError("금액은 0 초과, 정수 17자리·소수 2자리까지 입력해 주세요."); return; }
    const date = new Date(occurredAt);
    if (Number.isNaN(date.getTime())) { setError("거래 일시를 확인해 주세요."); return; }
    const common = { amount, occurredAt: date.toISOString(), memo };
    const body = mode === "transaction" ? { ...common, type, ...(editing ? { version: editing.version } : {}) }
      : transferEditing ? { ...common, outgoingVersion: transferEditing.outgoing.version, incomingVersion: transferEditing.incoming.version }
      : { ...common, fromAccountId: accountId, toAccountId: destination };
    const fingerprint = JSON.stringify([mode, accountId, editing?.id, transferEditing?.transferId, body]);
    if (pending.current?.fingerprint !== fingerprint) pending.current = { fingerprint, key: crypto.randomUUID() };
    const key = pending.current.key;
    sending.current = true; setBusy(true); setError("");
    try {
      if (mode === "transaction") {
        if (editing) await ledger.save.mutateAsync({ kind: "update", accountId, id: editing.id, body: { ...common, type, version: editing.version }, key });
        else await ledger.save.mutateAsync({ kind: "create", accountId, body: { ...common, type }, key });
      } else if (transferEditing) {
        await ledger.save.mutateAsync({ kind: "updateTransfer", id: transferEditing.transferId, body: { ...common, outgoingVersion: transferEditing.outgoing.version, incomingVersion: transferEditing.incoming.version }, key });
      } else await ledger.save.mutateAsync({ kind: "transfer", body: { ...common, fromAccountId: accountId, toAccountId: destination }, key });
      if (!alive.current) return;
      setMode(null); setNotice("거래를 저장했습니다.");

    } catch (cause) { if (alive.current) setError(cause instanceof Error ? cause.message : "저장에 실패했습니다. 같은 입력으로 재시도할 수 있습니다."); }
    finally { sending.current = false; if (alive.current) setBusy(false); }
  }
  const income = summary ? minor(summary.income) : 0n, expense = summary ? minor(summary.expense) : 0n;
  const largest = income > expense ? income : expense;
  const percentage = (value: bigint) => largest === 0n ? 0 : Number(value * 100n / largest);

  return { eligible, setSelection, account, accountId, page, setPage, month, setMonth, ledger, result, summary, loading, error, setError, notice, mode, setMode, editing, transferEditing, type, setType, amount, setAmount, occurredAt, setOccurredAt, memo, setMemo, destination, setDestination, busy, pending, open, edit, save, income, expense, percentage };
}
