"use client";
import { accountsApi } from "@/feature/accounts/accounts.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AccountType } from "@/feature/accounts/types";
import type { Member } from "@/feature/auth/types";
import { memberKey, sessionKey } from "@/core/query/client";

export const accountsKey = (id: number) => [...memberKey(id), "accounts"] as const;

export function useAccounts(memberId: number | null) {
  return useQuery({
    queryKey: accountsKey(memberId ?? 0),
    queryFn: ({ signal }) => accountsApi.listAccounts(signal),
    enabled: memberId !== null,
  });
}

type SaveAccount = { id?: number; name: string; type: AccountType; balance: string };
export function useSaveAccount(memberId: number | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveAccount) => input.id !== undefined
      ? accountsApi.renameAccount(input.id, input.name) : accountsApi.createAccount(input.name, input.type, input.balance),
    onSuccess: async () => {
      if (memberId !== null && client.getQueryData<Member | null>(sessionKey)?.id === memberId) {
        await client.invalidateQueries({ queryKey: accountsKey(memberId) });
      }
    },
  });
}
