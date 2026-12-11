import { request, mutate } from "../../core/api/http.ts";
import type { TransactionPage, TransactionInput, Transaction, TransferInput, Transfer } from "./types";

export const transactionsApi = {
  listTransactions: (accountId: number, page = 0, signal?: AbortSignal) => request<TransactionPage>(`/accounts/${accountId}/transactions?page=${page}&size=10`, { signal }),
  createTransaction: (accountId: number, body: TransactionInput, key: string) => mutate<Transaction>(`/accounts/${accountId}/transactions`, "POST", body, key),
  updateTransaction: (accountId: number, id: number, body: TransactionInput & { version: number }, key: string) => mutate<Transaction>(`/accounts/${accountId}/transactions/${id}`, "PATCH", body, key),
  transfer: (body: TransferInput, key: string) => mutate<Transfer>("/transfers", "POST", body, key),
  getTransfer: (id: string, signal?: AbortSignal) => request<Transfer>(`/transfers/${id}`, { signal }),
  updateTransfer: (id: string, body: Omit<TransferInput, "fromAccountId" | "toAccountId"> & { outgoingVersion: number; incomingVersion: number }, key: string) => mutate<Transfer>(`/transfers/${id}`, "PATCH", body, key),
};
