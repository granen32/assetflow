"use client";
import { passwordApi } from "@/feature/auth/password.api";
import { profileApi } from "@/feature/auth/profile.api";
import { sessionApi } from "@/feature/auth/session.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/core/api/http";
import type { Member } from "@/feature/auth/types";
import { clearQueryCache, sessionKey } from "@/core/query/client";

type Credentials = { mode: "login" | "register"; email: string; nickname: string; password: string };

export function useSession() {
  const client = useQueryClient();
  return useQuery({
    queryKey: sessionKey,
    queryFn: async ({ signal }) => {
      try { return await sessionApi.me(signal); }
      catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
        if (client.getQueryData(sessionKey)) window.dispatchEvent(new Event("assetflow:unauthorized"));
        return null;
      }
    },
    retry: false,
    staleTime: 0,
  });
}

export function useAuthActions() {
  const client = useQueryClient();
  async function replaceSession(member: Member | null) {
    await clearQueryCache(client);
    client.setQueryData(sessionKey, member);
  }
  const authenticate = useMutation({
    mutationFn: ({ mode, email, nickname, password }: Credentials) => mode === "register"
      ? sessionApi.register(email, nickname, password) : sessionApi.login(email, password),
    onSuccess: replaceSession,
  });
  const demo = useMutation({ mutationFn: sessionApi.demo, onSuccess: replaceSession });
  const logout = useMutation({ mutationFn: sessionApi.logout, onSuccess: () => replaceSession(null) });
  const nickname = useMutation({
    mutationFn: profileApi.updateNickname,
    onSuccess: member => {
      if (client.getQueryData<Member | null>(sessionKey)?.id === member.id) {
        client.setQueryData(sessionKey, member);
        void client.invalidateQueries({ queryKey: ["member", member.id, "board"] });
      }
    },
  });
  return { authenticate, demo, logout, nickname };
}

export function useChangePassword() {
  return useMutation({ mutationFn: ({ current, next }: { current: string; next: string }) => passwordApi.changePassword(current, next) });
}
