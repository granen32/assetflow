"use client";
import "./reports.css";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import ErrorCharts from "@/feature/diagnostics/components/ErrorCharts";
import QueryFeedback from "@/core/components/QueryFeedback";
import { useErrorReports } from "@/feature/diagnostics/controller/use-error-reports";
import ReportsSidebar from "./components/ReportsSidebar";
import ReportsHeader from "./components/ReportsHeader";
import ReportFilters from "./components/ReportFilters";
import ReportStats from "./components/ReportStats";
import ErrorEventsTable from "./components/ErrorEventsTable";
import RecentRunsTable from "./components/RecentRunsTable";
import ErrorTestDrawer from "./components/ErrorTestDrawer";
import ErrorReportDialog from "./components/ErrorReportDialog";
const date = (value: string) => new Date(value).toLocaleString("ko-KR");
export default function ErrorReports() {
  const reports = useErrorReports();
  return <div className="reports">
    <ReportsSidebar />
    <main className="report-main">
      <ReportsHeader
        data={reports.data}
        loading={reports.loading}
        setDrawer={reports.setDrawer}
        busy={reports.busy}
      />
      <ReportFilters
        changeDays={reports.changeDays}
        changeStatus={reports.changeStatus}
        changeSource={reports.changeSource}
        days={reports.days}
        status={reports.status}
        source={reports.source}
        refreshing={reports.queries.dashboard.isFetching}
        access={reports.access}
        loading={reports.loading}
        load={reports.load}
      />
      {reports.error && <div className="report-alert" role="alert">{reports.error} {reports.access === 401 && <Link href="/">로그인하기</Link>}{reports.access === 403 && <span> DB에서 ADMIN 등급을 부여받은 계정으로 로그인해 주세요.</span>}{reports.queryError && <button className="outline-button" onClick={reports.retryDashboard}>다시 시도</button>}</div>}
      {!reports.access && reports.queries.dashboard.isFetching && !reports.loading && <QueryFeedback pending label="최신 보고서를 확인하고 있습니다." />}{reports.loading && <p role="status" className="report-loading">
        <LoaderCircle className="spin" size={18} /> 서버 기록을 조회하고 있습니다.</p>}
      {reports.data && <ErrorCharts data={reports.data} onStatus={value => {
        if (value !== reports.status || reports.page !== 0) {
          reports.setStatus(value);
          reports.setPage(0);
        }
      }} />}
      {reports.data && <>
        <ReportStats data={reports.data} />
        <p className="report-meta">최근 발생: {reports.data.latestAt ? date(reports.data.latestAt) : "기록 없음"} · 정상 응답 테스트는 오류 집계에 포함하지 않습니다.</p>
        <ErrorEventsTable
          page={reports.page}
          setPage={reports.setPage}
          data={reports.data}
          loading={reports.loading}
          setSelected={reports.setSelected}
          setSaveError={reports.setSaveError}
        />
        <RecentRunsTable data={reports.data} setSelected={reports.setSelected} setSaveError={reports.setSaveError} />
      </>}
      {!reports.data && !reports.loading && !reports.error && <p>기록이 없습니다.</p>}
    </main>
    <ErrorTestDrawer
      changeScenario={reports.changeScenario}
      data={reports.data}
      drawer={reports.drawer}
      setDrawer={reports.setDrawer}
      busy={reports.busy}
      scenario={reports.scenario}
      result={reports.result}
      testError={reports.testError}
      run={reports.run}
    />
    <ErrorReportDialog
      data={reports.data}
      selected={reports.selected}
      setSelected={reports.setSelected}
      saving={reports.saving}
      saveError={reports.saveError}
      review={reports.review}
      selectedRun={reports.selectedRun}
    />
  </div>;
}
