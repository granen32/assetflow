"use client";
import { FlaskConical } from "lucide-react";
import type { useErrorReports } from "../controller/use-error-reports";
type ReportsHeaderProps = Pick<ReturnType<typeof useErrorReports>, "data" | "loading" | "setDrawer" | "busy">;
export default function ReportsHeader({ data, loading, setDrawer, busy }: ReportsHeaderProps) {
  return (<header>
    <div>
      <p className="eyebrow">OBSERVABILITY / ERROR REPORTS</p>
      <h1>오류 분석·검증 보고서</h1>
      <p>오류 발생부터 화면 대응 검증까지, 한곳에서 확인하세요.</p>
    </div>
    <button className="primary-button" disabled={!data || loading || busy} onClick={() => setDrawer(true)}>
      <FlaskConical size={17} /> 오류 테스트</button>
  </header>);
}
