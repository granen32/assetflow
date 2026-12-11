"use client";
import { RefreshCw } from "lucide-react";
import type { useErrorReports } from "../controller/use-error-reports";
type ReportFiltersProps = Pick<ReturnType<typeof useErrorReports>, "changeDays" | "changeStatus" | "changeSource" | "days" | "status" | "source" | "access" | "loading" | "load"> & { refreshing: boolean };
export default function ReportFilters({ changeDays, changeStatus, changeSource, days, status, source, refreshing, access, loading, load }: ReportFiltersProps) {
  return (<div className="report-toolbar">
    <label>기간<select value={days} onChange={e => changeDays(Number(e.target.value))}>{[1, 7, 30].map(d => <option key={d} value={d}>최근 {d}일</option>)}</select>
    </label>
    <label>상태 코드<select value={status} onChange={e => changeStatus(e.target.value)}>
      <option value="">전체</option>{[400, 401, 403, 404, 409, 429, 500, 503].map(s => <option key={s}>{s}</option>)}</select>
    </label>
    <label>발생 구분<select value={source} onChange={e => changeSource(e.target.value)}>
      <option value="all">전체 오류</option>
      <option value="actual">실제 요청 오류</option>
      <option value="test">의도적 테스트</option>
    </select>
    </label>
    <button className="outline-button" onClick={() => { void load(); }} disabled={refreshing || access !== null}>
      <RefreshCw size={14} className={loading ? "spin" : ""} /> 새로고침</button>
  </div>);
}
