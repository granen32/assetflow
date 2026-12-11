"use client";
import type { useDashboard } from "../controller/use-dashboard";
type DashboardHeaderProps = Pick<ReturnType<typeof useDashboard>, "openLogin" | "openProfile" | "member" | "nickname" | "sessionLoading" | "saving" | "setChangingPassword" | "logout">;
export default function DashboardHeader({ openLogin, openProfile, member, nickname, sessionLoading, saving, setChangingPassword, logout }: DashboardHeaderProps) {
  return (<header className="topbar">
    <span className="crumb">내 워크스페이스 <span>/</span> <b>대시보드</b>
    </span>
    <div className="top-actions">
      <span className="env-pill">
        <span className="dot" /> 포트폴리오 데모</span>{member ? <>
          <button
            className="profile"
            disabled={saving}
            onClick={openProfile}
            aria-label={`${nickname}님 프로필 수정`}
            title="프로필 수정"
          >{nickname.slice(0, 1)}</button>
          <button className="outline-button" disabled={saving} onClick={() => setChangingPassword(true)}>비밀번호 변경</button>
          <button className="outline-button" disabled={saving} onClick={() => void logout()}>로그아웃</button>
        </> : <button className="outline-button" disabled={sessionLoading} onClick={openLogin}>로그인</button>}</div>
  </header>);
}
