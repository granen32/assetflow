"use client";
import type { ErrorDashboard } from "@/feature/diagnostics/types";

const label = (date: string) => date.slice(5).replace("-", "/");

export default function ErrorCharts({ data, onStatus }: {
  data: ErrorDashboard;
  onStatus: (status: string) => void;
}) {
  const actual = data.daily.reduce((sum, day) => sum + day.actual, 0);
  const test = data.daily.reduce((sum, day) => sum + day.test, 0);
  const total = actual + test;
  const actualPercent = total ? Math.round(actual / total * 100) : 0;
  const peak = Math.max(1, ...data.daily.map(day => Math.max(day.actual, day.test)));
  const largest = Math.max(1, ...data.counts.map(item => item.count));
  const x = (i: number) => 44 + i * 580 / Math.max(1, data.daily.length - 1);
  const y = (value: number) => 190 - value / peak * 150;
  const line = (key: "actual" | "test") => data.daily.map((day, i) => `${x(i)},${y(day[key])}`).join(" ");
  const ticks = [...new Set([0, Math.floor((data.daily.length - 1) / 2), data.daily.length - 1])];

  return <section className="error-charts" aria-label="오류 시각화 대시보드">
    <figure className="report-panel trend-chart">
      <figcaption><h2>오류 발생 추이</h2><p>선택 기간 전체 · 한국 시간 일별 집계 · 날짜 양 끝은 일부 시간 포함</p></figcaption>
      <div className="chart-legend"><span><i className="actual-dot" />실제 요청 오류</span><span><i className="test-dot" />의도적 테스트</span></div>
      <svg viewBox="0 0 660 235" role="img" aria-labelledby="error-trend-title error-trend-description">
        <title id="error-trend-title">일별 오류 발생 추이</title>
        <desc id="error-trend-description">실제 요청 오류 {actual}건, 의도적 테스트 {test}건. 자세한 일별 값은 그래프 아래 데이터 표에서 확인할 수 있습니다.</desc>
        {[0, 0.5, 1].map(ratio => <g key={ratio}>
          <line
            x1="44"
            y1={y(peak * ratio)}
            x2="624"
            y2={y(peak * ratio)}
            stroke="#eceef6"
          />
          <text x="33" y={y(peak * ratio) + 4} textAnchor="end">{Number((peak * ratio).toFixed(1))}</text>
        </g>)}
        {ticks.map(i => <text
          key={i}
          x={x(i)}
          y="217"
          textAnchor="middle"
        >{label(data.daily[i].date)}</text>)}
        <polyline
          points={line("actual")}
          fill="none"
          stroke="#7454e7"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <polyline
          points={line("test")}
          fill="none"
          stroke="#e79b48"
          strokeWidth="3"
          strokeDasharray="6 5"
          strokeLinejoin="round"
        />
        {data.daily.map((day, i) => <g key={day.date}>
          <circle
            cx={x(i)}
            cy={y(day.actual)}
            r="4"
            fill="#7454e7"
          ><title>{`${day.date} 실제 오류 ${day.actual}건`}</title></circle>
          <circle
            cx={x(i)}
            cy={y(day.test)}
            r="3"
            fill="#e79b48"
          ><title>{`${day.date} 테스트 오류 ${day.test}건`}</title></circle>
        </g>)}
      </svg>
      {!total && <p className="chart-empty">현재 조회 조건에는 오류 기록이 없습니다.</p>}
      <details className="chart-data"><summary>일별 수치 보기</summary><div className="report-scroll"><table><caption className="chart-sr-only">그래프와 같은 필터를 적용한 전체 일별 집계</caption><thead><tr><th>날짜 (KST)</th><th>실제 오류</th><th>테스트 오류</th></tr></thead><tbody>{data.daily.map(day => <tr key={day.date}><td>{day.date}</td><td>{day.actual}</td><td>{day.test}</td></tr>)}</tbody></table></div></details>
    </figure>

    <figure className="report-panel distribution-chart">
      <figcaption><h2>발생 구분 비율</h2><p>동일한 조회 조건의 오류만 비교합니다.</p></figcaption>
      <div
        className="error-donut"
        role="img"
        aria-label={`실제 요청 오류 ${actual}건 (${actualPercent}%), 테스트 오류 ${test}건 (${total ? 100 - actualPercent : 0}%)`}
        style={{ background: total ? `conic-gradient(#7454e7 0% ${actualPercent}%, #e79b48 ${actualPercent}% 100%)` : "#eceef5" }}
      >
        <div><strong>{total.toLocaleString()}</strong><span>전체 오류</span></div>
      </div>
      <dl className="donut-values"><div><dt><i className="actual-dot" />실제 요청 오류</dt><dd>{actual.toLocaleString()}건 <small>{actualPercent}%</small></dd></div><div><dt><i className="test-dot" />의도적 테스트</dt><dd>{test.toLocaleString()}건 <small>{total ? 100 - actualPercent : 0}%</small></dd></div></dl>
    </figure>

    <figure className="report-panel code-chart">
      <figcaption><h2>HTTP 상태별 발생 건수</h2><p>막대를 선택하면 해당 상태의 보고서로 필터링합니다.</p></figcaption>
      <div className="code-bars">{data.counts.length ? data.counts.map(item => <button key={item.status} onClick={() => onStatus(String(item.status))} aria-label={`HTTP ${item.status}, ${item.count}건. 이 상태로 필터`}>
        <span className="code-label">HTTP {item.status}</span><span className="code-track"><span style={{ width: `${item.count / largest * 100}%` }} className={item.status >= 500 ? "server-error-bar" : "client-error-bar"} /></span><strong>{item.count.toLocaleString()}건</strong>
      </button>) : <p className="chart-empty">표시할 상태 코드가 없습니다.</p>}</div>
    </figure>
  </section>;
}
