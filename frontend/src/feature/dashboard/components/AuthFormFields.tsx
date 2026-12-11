"use client";
import type { useDashboard } from "../controller/use-dashboard";

type AuthFormFieldsProps = Pick<ReturnType<typeof useDashboard>, "switchAuthMode" | "modal" | "email" | "setEmail" | "memberName" | "setMemberName" | "password" | "setPassword">;
export default function AuthFormFields({ switchAuthMode, modal, email, setEmail, memberName, setMemberName, password, setPassword }: AuthFormFieldsProps) {
  return (<>
    <label>이메일<input
      type="email"
      autoComplete="username"
      value={email}
      onChange={e => setEmail(e.target.value)}
      placeholder="study@example.com"
      maxLength={255}
      required
    />
    </label>
    {modal === "register" && <label>닉네임<input
      value={memberName}
      onChange={e => setMemberName(e.target.value)}
      placeholder="홍길동"
      maxLength={80}
      required
    />
    </label>}
    <label>비밀번호<input
      type="password"
      autoComplete={modal === "register" ? "new-password" : "current-password"}
      minLength={modal === "register" ? 8 : undefined}
      maxLength={72}
      value={password}
      onChange={e => setPassword(e.target.value)}
      placeholder={modal === "register" ? "8자 이상 (최대 72바이트)" : "비밀번호"}
      required
    />
    </label>
    <button type="button" className="outline-button" onClick={switchAuthMode}>{modal === "login" ? "처음이신가요? 회원가입" : "이미 계정이 있나요? 로그인"}</button>
  </>);
}
