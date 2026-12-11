import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "../api/http.ts";

export const sessionKey = ["session"] as const;
export const memberKey = (memberId: number) => ["member", memberId] as const;

export function clearQueryCache(client: QueryClient) {
  const cancelled = client.cancelQueries();
  client.clear();
  return cancelled;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status < 500),
        refetchOnWindowFocus: true,
      },
      // 변경 요청은 중복 실행을 피하도록 사용자가 명시적으로 재시도한다.
      mutations: { retry: false },
    },
  });
}
