"use client";
import { useEffect, useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { clearQueryCache, createQueryClient, sessionKey } from "@/core/query/client";

export default function Providers({ children }: { children: ReactNode }) {
  // 서버 요청 사이에 회원 캐시를 공유하지 않는다.
  const [client] = useState(createQueryClient);
  useEffect(() => {
    const expire = () => {
      void clearQueryCache(client);
      client.setQueryData(sessionKey, null);
    };
    window.addEventListener("assetflow:unauthorized", expire);
    return () => window.removeEventListener("assetflow:unauthorized", expire);
  }, [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
