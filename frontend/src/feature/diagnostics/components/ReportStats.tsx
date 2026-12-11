"use client";
import type { useErrorReports } from "../controller/use-error-reports";
type ReportStatsProps = Pick<ReturnType<typeof useErrorReports>, "data">;
export default function ReportStats({ data }: ReportStatsProps) {
  if (!data)
    return null;
  return (<section className="report-stats" aria-label="조회 조건에 따른 오류 집계">
    <article>
      <span>전체 오류</span>
      <strong>{data.total.toLocaleString()}</strong>
      <small>현재 필터 기준</small>
    </article>{[400, 401, 500].map(code => <article key={code}>
      <span>HTTP {code}</span>
      <strong>{data.counts.find(c => c.status === code)?.count ?? 0}</strong>
      <small>{code === 400 ? "잘못된 요청" : code === 401 ? "인증 필요" : "서버 오류"}</small>
    </article>)}</section>);
}
