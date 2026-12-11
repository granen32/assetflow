"use client";
import { CheckCircle2 } from "lucide-react";
import type { useErrorReports } from "../controller/use-error-reports";
const date = (value: string) => new Date(value).toLocaleString("ko-KR");
type ErrorEventsTableProps = Pick<ReturnType<typeof useErrorReports>, "page" | "setPage" | "data" | "loading" | "setSelected" | "setSaveError">;
export default function ErrorEventsTable({ page, setPage, data, loading, setSelected, setSaveError }: ErrorEventsTableProps) {
  if (!data)
    return null;
  return (<section className="report-panel">
    <h2>오류 발생 이력 <small>{data.total}건</small>
    </h2>
    <div className="report-scroll">
      <table>
        <thead>
          <tr>
            <th>발생 시각</th>
            <th>상태</th>
            <th>경로</th>
            <th>구분</th>
            <th>응답 시간</th>
            <th>보고서</th>
          </tr>
        </thead>
        <tbody>{data.events.map(event => <tr key={event.id}>
          <td>{date(event.occurredAt)}</td>
          <td>
            <b className={`status-badge s${event.status}`}>{event.status}</b>
          </td>
          <td>
            <code>{event.path}</code>
          </td>
          <td>{event.testRunId ? "테스트" : "실제 요청"}</td>
          <td>{event.durationMs} ms</td>
          <td>
            <button className="report-link" onClick={() => { setSaveError(""); setSelected(data.runs.find(r => r.id === event.testRunId) ?? event); }}>상세 보기</button>
          </td>
        </tr>)}</tbody>
      </table>
    </div>{!data.events.length && <div className="report-empty">
      <CheckCircle2 size={28} />
      <p>조회 조건에 해당하는 오류가 없습니다.</p>
      <small>테스트를 실행하거나 조회 조건을 변경해 보세요.</small>
    </div>}<footer>
      <button disabled={page === 0 || loading} onClick={() => { setPage(p => p - 1); }}>이전</button>
      <span>{page + 1} / {Math.max(1, Math.ceil(data.total / data.size))}</span>
      <button disabled={(page + 1) * data.size >= data.total || loading} onClick={() => { setPage(p => p + 1); }}>다음</button>
    </footer>
  </section>);
}
