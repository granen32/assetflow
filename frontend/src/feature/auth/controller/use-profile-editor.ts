"use client";
import { useRef, useState, type FormEvent } from "react";
import type { Member } from "../types";

export type ProfileEditorProps = {
  member: Member;
  onSave: (nickname: string) => Promise<Member>;
  onClose: () => void;
};

export function useProfileEditor({ member, onSave }: ProfileEditorProps) {
  const [nickname, setNickname] = useState(member.nickname);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const sending = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    if (!nickname.trim() || nickname.length > 80) {
      setError("닉네임은 공백만 입력할 수 없으며 최대 80자입니다."); return;
    }
    sending.current = true; setSaving(true); setError(""); setNotice("");
    try {
      const updated = await onSave(nickname.trim());
      setNickname(updated.nickname); setNotice("닉네임을 저장했습니다.");
    } catch (error) { setError(error instanceof Error ? error.message : "저장에 실패했습니다."); }
    finally { sending.current = false; setSaving(false); }
  }
  return { nickname, setNickname, saving, error, notice, submit };
}
