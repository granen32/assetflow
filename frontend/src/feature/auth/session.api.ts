import { request, mutate } from "../../core/api/http.ts";
import type { Member } from "./types";

export const sessionApi = {
  demo: () => mutate<Member>("/auth/demo", "POST"),
  register: (email: string, nickname: string, password: string) =>
    mutate<Member>("/auth/register", "POST", { email, nickname, password }),
  login: (email: string, password: string) => mutate<Member>("/auth/login", "POST", { email, password }),
  logout: () => mutate<void>("/auth/logout", "POST"),
  me: (signal?: AbortSignal) => request<Member>("/auth/me", { signal }),
};
