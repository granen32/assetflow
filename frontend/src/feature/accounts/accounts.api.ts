import { request, mutate } from "../../core/api/http.ts";
import type { Account, AccountType } from "./types";

export const accountsApi = {
  listAccounts: (signal?: AbortSignal) => request<Account[]>("/accounts", { signal }),
  createAccount: (name: string, type: AccountType, openingBalance: string) =>
    mutate<Account>("/accounts", "POST", { name, type, openingBalance, currency: "KRW" }),
  renameAccount: (accountId: number, name: string) => mutate<Account>(`/accounts/${accountId}`, "PATCH", { name }),
};
