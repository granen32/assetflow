"use client";
import { LoaderCircle, X } from "lucide-react";
import ModalFrame from "@/core/components/ModalFrame";
import { usePasswordChange, type PasswordChangeModalProps } from "@/feature/auth/controller/use-password-change";

export default function PasswordChangeModal(props: PasswordChangeModalProps) {
  const {
    current, setCurrent, next, setNext, confirm, setConfirm,
    busy, error, submit, onClose,
  } = usePasswordChange(props);
  return <ModalFrame labelledBy="password-title" busy={busy} onClose={onClose}>
    <div className="modal-heading"><div><h2 id="password-title">비밀번호 변경</h2><p>변경 후 모든 기기에서 다시 로그인해야 합니다.</p></div><button className="icon-button" aria-label="비밀번호 변경 닫기" disabled={busy} onClick={onClose}><X size={18} /></button></div>
    <form className="modal-form" onSubmit={submit}>
      <label>현재 비밀번호<input type="password" autoComplete="current-password" required maxLength={72} disabled={busy} value={current} onChange={e => setCurrent(e.target.value)} /></label>
      <label>새 비밀번호<input type="password" autoComplete="new-password" required minLength={12} maxLength={72} disabled={busy} value={next} onChange={e => setNext(e.target.value)} /></label>
      <label>새 비밀번호 확인<input type="password" autoComplete="new-password" required minLength={12} maxLength={72} disabled={busy} value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
      {error && <p className="error-banner" role="alert">{error}</p>}
      <div className="modal-actions"><button className="outline-button" type="button" disabled={busy} onClick={onClose}>취소</button><button className="primary-button" disabled={busy}>{busy && <LoaderCircle size={15} className="spin" />}{busy ? "변경 중…" : "비밀번호 변경"}</button></div>
    </form>
  </ModalFrame>;
}
