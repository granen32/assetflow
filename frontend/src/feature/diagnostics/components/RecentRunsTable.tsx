"use client";
import type { useErrorReports } from "../controller/use-error-reports";
const date = (value: string) => new Date(value).toLocaleString("ko-KR");
type RecentRunsTableProps = Pick<ReturnType<typeof useErrorReports>, "data" | "setSelected" | "setSaveError">;
export default function RecentRunsTable({ data, setSelected, setSaveError }: RecentRunsTableProps) {
  if (!data)
    return null;
  return (<section className="report-panel">
    <h2>최근 검증 실행 <small>필터와 별개 · 최근 30일 최대 50건</small>
    </h2>
    <div className="report-scroll">
      <table>
        <thead>
          <tr>
            <th>실행 시각</th>
            <th>기대 / 실제</th>
            <th>HTTP 검증</th>
            <th>화면 수동 확인</th>
            <th>보고서</th>
          </tr>
        </thead>
        <tbody>{data.runs.map(run => <tr key={run.id}>
          <td>{date(run.occurredAt)}</td>
          <td>{run.expectedStatus} / {run.actualStatus ?? "처리 중"}</td>
          <td>{run.actualStatus === null ? "미완료" : run.actualStatus === run.expectedStatus ? "일치" : "불일치"}</td>
          <td>{run.review === "PENDING" ? "확인 대기" : run.review === "PASS" ? "통과" : "실패"}</td>
          <td>
            <button className="report-link" onClick={() => { setSaveError(""); setSelected(run); }}>검증 보고서</button>
          </td>
        </tr>)}</tbody>
      </table>
    </div>{!data.runs.length && <p className="report-empty">아직 실행한 테스트가 없습니다.</p>}</section>);
}
