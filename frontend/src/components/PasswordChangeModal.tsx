"use client";

import { FormEvent, useRef, useState } from "react";
import { LoaderCircle, X } from "lucide-react";
import ModalFrame from "@/components/ModalFrame";
import { assetApi } from "@/lib/api";

export default function PasswordChangeModal({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    if (next.length < 12 || new TextEncoder().encode(next).length > 72) { setError("새 비밀번호는 12자 이상, UTF-8 72바이트 이하여야 합니다."); return; }
    if (next !== confirm) { setError("새 비밀번호 확인이 일치하지 않습니다."); return; }
    if (current === next) { setError("현재와 다른 비밀번호를 입력해 주세요."); return; }
    sending.current = true; setBusy(true); setError("");
    try {
      await assetApi.changePassword(current, next);
      setCurrent(""); setNext(""); setConfirm(""); onChanged();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "비밀번호를 변경하지 못했습니다."); }
    finally { sending.current = false; setBusy(false); }
  }
  return <ModalFrame labelledBy="password-title" busy={busy} onClose={onClose}>
    <div className="modal-heading"><div><h2 id="password-title">비밀번호 변경</h2><p>변경 후 모든 기기에서 다시 로그인해야 합니다.</p></div><button className="icon-button" aria-label="비밀번호 변경 닫기" disabled={busy} onClick={onClose}><X size={18}/></button></div>
    <form className="modal-form" onSubmit={submit}>
      <label>현재 비밀번호<input type="password" autoComplete="current-password" required maxLength={72} disabled={busy} value={current} onChange={e => setCurrent(e.target.value)}/></label>
      <label>새 비밀번호<input type="password" autoComplete="new-password" required minLength={12} maxLength={72} disabled={busy} value={next} onChange={e => setNext(e.target.value)}/></label>
      <label>새 비밀번호 확인<input type="password" autoComplete="new-password" required minLength={12} maxLength={72} disabled={busy} value={confirm} onChange={e => setConfirm(e.target.value)}/></label>
      {error && <p className="error-banner" role="alert">{error}</p>}
      <div className="modal-actions"><button className="outline-button" type="button" disabled={busy} onClick={onClose}>취소</button><button className="primary-button" disabled={busy}>{busy && <LoaderCircle size={15} className="spin"/>}{busy ? "변경 중…" : "비밀번호 변경"}</button></div>
    </form>
  </ModalFrame>;
}
