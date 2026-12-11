import { request } from "../../core/api/http.ts";
import type { MonthlySummary } from "./types";

export const summaryApi = {
  monthly: (month: string, signal?: AbortSignal) => request<MonthlySummary>(`/summary/monthly?month=${encodeURIComponent(month)}`, { signal }),
};
