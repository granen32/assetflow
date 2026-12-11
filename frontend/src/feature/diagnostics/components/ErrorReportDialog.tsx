"use client";
import { X } from "lucide-react";
import ModalFrame from "@/core/components/ModalFrame";
import type { useErrorReports } from "../controller/use-error-reports";
const date = (value: string) => new Date(value).toLocaleString("ko-KR");
const guide: Record<number, string> = {
  200: "요청이 정상 처리되었습니다. 결과를 확인하세요.",
  400: "입력 형식을 확인하고 값을 수정한 뒤 다시 실행하세요.",
  401: "로그인이 필요합니다. 실제 인증 만료 시 로그인 화면으로 이동하세요.",
  403: "관리자 권한 또는 CSRF 토큰을 확인하세요.",
  500: "일시적인 서버 오류입니다. 잠시 후 재시도하세요.",
};
type ErrorReportDialogProps = Pick<ReturnType<typeof useErrorReports>, "data" | "selected" | "setSelected" | "saving" | "saveError" | "review" | "selectedRun">;
export default function ErrorReportDialog({ data, selected, setSelected, saving, saveError, review, selectedRun }: ErrorReportDialogProps) {
  return (data && selected && <ModalFrame labelledBy="detail-title" busy={saving} onClose={() => setSelected(null)}>
    <div className="modal-heading">
      <div>
        <p className="eyebrow">VALIDATION REPORT</p>
        <h2 id="detail-title">{selectedRun ? "오류 대응 검증 보고서" : "오류 발생 상세"}</h2>
      </div>
      <button
        className="icon-button"
        aria-label="보고서 닫기"
        disabled={saving}
        onClick={() => setSelected(null)}
      >
        <X size={18} />
      </button>
    </div>
    <dl className="report-detail">
      <dt>기록 ID</dt>
      <dd>{selected.id}</dd>
      <dt>발생 시각</dt>
      <dd>{date(selected.occurredAt)}</dd>
      <dt>응답 시간</dt>
      <dd>{selected.durationMs ?? "미완료"} ms</dd>{selectedRun ? <>
        <dt>기대 / 실제 상태</dt>
        <dd>{selectedRun.expectedStatus} / {selectedRun.actualStatus ?? "미완료"}</dd>
        <dt>HTTP 검증</dt>
        <dd>{selectedRun.actualStatus === null ? "미완료" : selectedRun.actualStatus === selectedRun.expectedStatus ? "일치" : "불일치"}</dd>
        <dt>화면 수동 확인</dt>
        <dd>{selectedRun.review}</dd>
        <dt>실행자 회원 ID</dt>
        <dd>{selectedRun.memberId}</dd>
      </> : "path" in selected && <>
        <dt>상태 / 구분</dt>
        <dd>{selected.status} / {selected.testRunId ? "테스트" : "실제 요청"}</dd>
        <dt>정규화 경로</dt>
        <dd>{selected.path}</dd>
        <dt>대응 안내</dt>
        <dd>{guide[selected.status] ?? "요청 조건과 서버 상태를 확인하세요."}</dd>
      </>}</dl>{selectedRun && <>
        <h3>화면 수동 확인 항목</h3>
        <ul className="report-checks">
          <li>실행 중 스피너와 중복 실행 방지가 표시됨</li>
          <li>상태 코드에 맞는 오류 문구와 다음 행동이 표시됨</li>
          <li>재시도 또는 로그인 안내가 동작함</li>
          <li>집계와 실행 보고서가 갱신됨</li>
        </ul>
        <p className="report-meta">HTTP 검증과 별개로 위 항목을 직접 확인한 후 저장하세요.</p>
        <div className="report-review">
          <button disabled={saving || selectedRun.actualStatus === null} onClick={() => void review("PASS")}>화면 확인 통과</button>
          <button disabled={saving || selectedRun.actualStatus === null} onClick={() => void review("FAIL")}>화면 확인 실패</button>
          <button disabled={saving || selectedRun.actualStatus === null} onClick={() => void review("PENDING")}>대기</button>
        </div>{saving && <p role="status">저장 중…</p>}{saveError && <p role="alert">{saveError}</p>}</>}</ModalFrame>);
}
