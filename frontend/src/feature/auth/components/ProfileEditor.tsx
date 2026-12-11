"use client";
import ModalFrame from "@/core/components/ModalFrame";
import { useProfileEditor, type ProfileEditorProps } from "../controller/use-profile-editor";

export default function ProfileEditor(props: ProfileEditorProps) {
  const { nickname, setNickname, saving, error, notice, submit } = useProfileEditor(props);
  return <ModalFrame labelledBy="profile-title" busy={saving} onClose={props.onClose}>
    <h2 id="profile-title">프로필 수정</h2>
    <form className="modal-form" onSubmit={submit}>
      <label>닉네임<input value={nickname} maxLength={80} disabled={saving} onChange={event => setNickname(event.target.value)} required /></label>
      <label>이메일<input type="email" value={props.member.email} readOnly /></label>
      {error && <p className="error-banner" role="alert">{error}</p>}
      {notice && <p className="ledger-message" role="status">{notice}</p>}
      <div className="modal-actions"><button type="button" className="outline-button" disabled={saving} onClick={props.onClose}>닫기</button><button className="primary-button" disabled={saving}>{saving ? "저장 중..." : "저장"}</button></div>
    </form>
  </ModalFrame>;
}
