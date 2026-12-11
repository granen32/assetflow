"use client";
import { FormEvent, useRef, useState } from "react";
import { useChangePassword } from "@/feature/auth/controller/queries";

export type PasswordChangeModalProps = { onClose: () => void; onChanged: () => void };

export function usePasswordChange({ onClose, onChanged }: PasswordChangeModalProps) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const mutation = useChangePassword();
  const busy = mutation.isPending;
  const [error, setError] = useState("");
  const sending = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    if (next.length < 12 || new TextEncoder().encode(next).length > 72) { setError("새 비밀번호는 12자 이상, UTF-8 72바이트 이하여야 합니다."); return; }
    if (next !== confirm) { setError("새 비밀번호 확인이 일치하지 않습니다."); return; }
    if (current === next) { setError("현재와 다른 비밀번호를 입력해 주세요."); return; }
    sending.current = true; setError("");
    try {
      await mutation.mutateAsync({ current, next });
      setCurrent(""); setNext(""); setConfirm(""); onChanged();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "비밀번호를 변경하지 못했습니다."); }
    finally { sending.current = false; }
  }

  return { current, setCurrent, next, setNext, confirm, setConfirm, busy, error, submit, onClose };
}
