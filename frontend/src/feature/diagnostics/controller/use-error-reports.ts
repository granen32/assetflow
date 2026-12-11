"use client";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/core/api/http";
import type { ErrorEvent, ErrorRun, ErrorTestResult } from "@/feature/diagnostics/types";
import { useSession } from "@/feature/auth/controller/queries";
import { useDiagnostics } from "./queries";

function explain(error: unknown) {
  if (error instanceof ApiError) return `${error.status} · ${error.message}`;
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return "응답 시간이 초과되었습니다. 서버 상태를 확인하고 재시도하세요.";
  return "서버에 연결할 수 없습니다. 네트워크를 확인하고 재시도하세요.";
}

export function useErrorReports() {
  const session = useSession();
  const member = session.data ?? null;
  const [days, setDays] = useState(7), [status, setStatus] = useState(""), [source, setSource] = useState("all"), [page, setPage] = useState(0);
  const queries = useDiagnostics(member, days, status, source, page);
  const queryError = session.error ?? queries.dashboard.error;
  const access = queryError instanceof ApiError ? queryError.status : !session.isPending && !member ? 401 : member?.role === "USER" ? 403 : null;
  const data = access === null ? queries.dashboard.data : undefined;
  const loading = session.isPending || (!!member && member.role === "ADMIN" && queries.dashboard.isPending);
  const error = queryError ? explain(queryError) : access === 401 ? "로그인이 필요합니다." : access === 403 ? "관리자 권한이 필요합니다." : "";
  const load = queries.refresh;
  const [drawer, setDrawer] = useState(false), [busy, setBusy] = useState(false);
  const [scenario, setScenario] = useState(400), [result, setResult] = useState<ErrorTestResult | null>(null), [testError, setTestError] = useState("");
  const [selected, setSelected] = useState<ErrorRun | ErrorEvent | null>(null);
  const [saving, setSaving] = useState(false), [saveError, setSaveError] = useState("");
  const generation = useRef(0), executing = useRef(false);
  useEffect(() => {
    const reset = () => { generation.current++; setSelected(null); setDrawer(false); setResult(null); };
    const tracker = generation;
    window.addEventListener("assetflow:unauthorized", reset);
    return () => { tracker.current++; window.removeEventListener("assetflow:unauthorized", reset); };
  }, []);
  async function run() {
    if (executing.current) return;
    executing.current = true; setBusy(true); setResult(null); setTestError("");
    try { const version = generation.current; const next = await queries.run.mutateAsync(scenario); if (version === generation.current) setResult(next); }
    catch (e) { setTestError(explain(e)); if (e instanceof ApiError && [401,403].includes(e.status)) await load(); }
    finally { executing.current = false; setBusy(false); }
  }
  async function review(value: "PASS" | "FAIL" | "PENDING") {
    if (!selected || !("expectedStatus" in selected) || saving) return;
    setSaving(true); setSaveError("");
    try { const version = generation.current; await queries.review.mutateAsync({ id: selected.id, value }); if (version === generation.current) setSelected({ ...selected, review: value }); }
    catch (e) { setSaveError(explain(e)); }
    finally { setSaving(false); }
  }
  const selectedRun = selected && "expectedStatus" in selected ? selected : null;

  function changeDays(value: number) { setDays(value); setPage(0); }
  function changeStatus(value: string) { setStatus(value); setPage(0); }
  function changeSource(value: string) { setSource(value); setPage(0); }
  function changeScenario(value: number) { setScenario(value); setResult(null); setTestError(""); }
  function retryDashboard() { if (session.error) void session.refetch(); else void queries.dashboard.refetch(); }
  return { changeDays, changeStatus, changeSource, changeScenario, retryDashboard, session, days, setDays, status, setStatus, source, setSource, page, setPage, queries, queryError, access, data, loading, error, load, drawer, setDrawer, busy, scenario, setScenario, result, setResult, testError, setTestError, selected, setSelected, saving, saveError, setSaveError, run, review, selectedRun };
}
