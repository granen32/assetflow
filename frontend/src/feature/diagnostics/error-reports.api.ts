import { request, mutate, ApiError } from "../../core/api/http.ts";
import type { ErrorDashboard, ErrorTestResult } from "./types";

export const reportsApi = {
  errorDashboard: (days: number, status: string, source: string, page: number, signal?: AbortSignal) => request<ErrorDashboard>(`/admin/errors?days=${days}&source=${encodeURIComponent(source)}&page=${page}${status ? `&status=${encodeURIComponent(status)}` : ""}`, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000) }),
  runErrorTest: async (status: number): Promise<ErrorTestResult> => {
    try {
      const body = await mutate<{ message: string; runId: string }>(`/admin/error-tests/${status}`, "POST", undefined, undefined, 15000);
      return { status: 200, message: body.message, runId: body.runId };
    } catch (error) {
      if (error instanceof ApiError && error.runId) return { status: error.status, message: error.message, runId: error.runId, traceId: error.traceId };
      throw error;
    }
  },
  reviewErrorTest: (id: string, review: "PASS" | "FAIL" | "PENDING") => mutate<void>(`/admin/error-tests/${encodeURIComponent(id)}`, "PATCH", { review }, undefined, 15000),
};
