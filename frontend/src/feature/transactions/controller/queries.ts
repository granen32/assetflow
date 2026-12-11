"use client";
import { summaryApi } from "@/feature/transactions/summary.api";
import { transactionsApi } from "@/feature/transactions/transactions.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Member } from "@/feature/auth/types";
import type { TransactionInput, TransferInput } from "@/feature/transactions/types";
import { memberKey, sessionKey } from "@/core/query/client";
import { accountsKey } from "@/feature/accounts/controller/queries";

const ledgerKey = (id: number) => [...memberKey(id), "ledger"] as const;
type SaveLedger =
  | { kind: "create"; accountId: number; body: TransactionInput; key: string }
  | { kind: "update"; accountId: number; id: number; body: TransactionInput & { version: number }; key: string }
  | { kind: "transfer"; body: TransferInput; key: string }
  | { kind: "updateTransfer"; id: string; body: Omit<TransferInput, "fromAccountId" | "toAccountId"> & { outgoingVersion: number; incomingVersion: number }; key: string };

export function useLedger(memberId: number, accountId: number | undefined, page: number, month: string) {
  const client = useQueryClient();
  const rows = useQuery({
    queryKey: [...ledgerKey(memberId), "transactions", accountId, page],
    queryFn: ({ signal }) => transactionsApi.listTransactions(accountId!, page, signal),
    enabled: accountId !== undefined,
  });
  const summary = useQuery({
    queryKey: [...ledgerKey(memberId), "monthly", month],
    queryFn: ({ signal }) => summaryApi.monthly(month, signal),
    enabled: /^\d{4}-\d{2}$/.test(month),
  });
  const save = useMutation({
    mutationFn: async (input: SaveLedger) => {
      switch (input.kind) {
        case "create": return transactionsApi.createTransaction(input.accountId, input.body, input.key);
        case "update": return transactionsApi.updateTransaction(input.accountId, input.id, input.body, input.key);
        case "transfer": return transactionsApi.transfer(input.body, input.key);
        case "updateTransfer": return transactionsApi.updateTransfer(input.id, input.body, input.key);
      }
    },
    onSuccess: async () => {
      if (client.getQueryData<Member | null>(sessionKey)?.id !== memberId) return;
      await Promise.all([
        client.invalidateQueries({ queryKey: ledgerKey(memberId) }),
        client.invalidateQueries({ queryKey: accountsKey(memberId) }),
      ]);
    },
  });
  const transfer = useMutation({
    mutationFn: (id: string) => client.fetchQuery({
      queryKey: [...ledgerKey(memberId), "transfer", id],
      queryFn: ({ signal }) => transactionsApi.getTransfer(id, signal),
      staleTime: 0,
    }),
  });
  return { rows, summary, save, transfer, refresh: () => { void client.invalidateQueries({ queryKey: ledgerKey(memberId) }); } };
}
