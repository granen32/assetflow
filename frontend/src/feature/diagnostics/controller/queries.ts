"use client";
import { reportsApi } from "@/feature/diagnostics/error-reports.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Member } from "@/feature/auth/types";
import { memberKey, sessionKey } from "@/core/query/client";

export function useDiagnostics(member: Member | null, days: number, status: string, source: string, page: number) {
  const client = useQueryClient();
  const root = [...memberKey(member?.id ?? 0), "diagnostics"];
  const dashboard = useQuery({
    queryKey: [...root, days, status, source, page],
    queryFn: ({ signal }) => reportsApi.errorDashboard(days, status, source, page, signal),
    enabled: member !== null && member.role === "ADMIN",
    retry: false,
  });
  const refresh = async () => {
    if (member && client.getQueryData<Member | null>(sessionKey)?.id === member.id) await client.invalidateQueries({ queryKey: root });
  };
  const run = useMutation({ mutationFn: reportsApi.runErrorTest, onSuccess: refresh });
  const review = useMutation({
    mutationFn: ({ id, value }: { id: string; value: "PASS" | "FAIL" | "PENDING" }) => reportsApi.reviewErrorTest(id, value),
    onSuccess: refresh,
  });
  return { dashboard, run, review, refresh };
}
