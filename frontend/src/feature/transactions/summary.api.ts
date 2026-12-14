import { request } from "../../core/api/http.ts";
import type { CashflowTrend, MonthlySummary } from "./types";

export const summaryApi = {
  trend: (month: string, signal?: AbortSignal) => request<CashflowTrend>(`/summary/trend?month=${encodeURIComponent(month)}`, { signal }),
  monthly: (month: string, signal?: AbortSignal) => request<MonthlySummary>(`/summary/monthly?month=${encodeURIComponent(month)}`, { signal }),
};
