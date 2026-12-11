"use client";
import { FlaskConical, LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import ModalFrame from "@/core/components/ModalFrame";
import type { useErrorReports } from "../controller/use-error-reports";
const guide: Record<number, string> = {
  200: "요청이 정상 처리되었습니다. 결과를 확인하세요.",
  400: "입력 형식을 확인하고 값을 수정한 뒤 다시 실행하세요.",
  401: "로그인이 필요합니다. 실제 인증 만료 시 로그인 화면으로 이동하세요.",
  403: "관리자 권한 또는 CSRF 토큰을 확인하세요.",
  500: "일시적인 서버 오류입니다. 잠시 후 재시도하세요.",
};
type ErrorTestDrawerProps = Pick<ReturnType<typeof useErrorReports>, "changeScenario" | "data" | "drawer" | "setDrawer" | "busy" | "scenario" | "result" | "testError" | "run">;
export default function ErrorTestDrawer({ changeScenario, data, drawer, setDrawer, busy, scenario, result, testError, run }: ErrorTestDrawerProps) {
  return (data && drawer && <div className="report-drawer">
    <ModalFrame labelledBy="test-title" busy={busy} onClose={() => setDrawer(false)}>
      <div className="modal-heading">
        <div>
          <p className="eyebrow">CONTROLLED SIMULATION</p>
          <h2 id="test-title">오류 대응 테스트</h2>
        </div>
        <button
          aria-label="테스트 닫기"
          className="icon-button"
          disabled={busy}
          onClick={() => setDrawer(false)}
        >
          <X size={18} />
        </button>
      </div>
      <p>실제 HTTP 응답을 재현합니다. 계좌·거래 데이터와 로그인 쿠키는 유지됩니다.</p>
      <label className="report-field">테스트 시나리오<select disabled={busy} value={scenario} onChange={e => changeScenario(Number(e.target.value))}>{[400, 401, 403, 500, 200].map(code => <option key={code} value={code}>HTTP {code} · {code === 200 ? "정상 응답" : "오류 재현"}</option>)}</select>
      </label>
      <div className="report-hint">예상 대응: {guide[scenario]}</div>{!data?.testsEnabled && <p className="report-alert">오류 재현이 비활성입니다. 서버에서 ERROR_TESTS_ENABLED=true를 설정하세요.</p>}<button className="primary-button" disabled={busy || !data?.testsEnabled} onClick={() => void run()}>{busy ? <LoaderCircle className="spin" size={17} /> : <FlaskConical size={17} />} {busy ? "응답 및 기록 검증 중…" : "테스트 실행"}</button>
      <div aria-live="polite">{testError && <p role="alert" className="report-alert">{testError}</p>}{result && <div className={`report-result ${result.status >= 400 ? "failed-response" : ""}`}>
        <b>HTTP {result.status} · {result.status === scenario ? "기대 응답 일치" : "기대 응답 불일치"}</b>
        <p>{result.message}</p>
        <p>{guide[result.status]}</p>
        <small>실행 ID: {result.runId}</small>{result.status === 401 && <p>
          <Link href="/">로그인 화면으로 이동</Link>
        </p>}<button className="outline-button" onClick={() => void run()}>같은 시나리오 재시도</button>
      </div>}</div>
      <p className="report-meta">응답 상태가 일치해도 화면 검증은 완료되지 않습니다. 실행 후 검증 보고서에서 수동 확인 결과를 남기세요.</p>
    </ModalFrame>
  </div>);
}
