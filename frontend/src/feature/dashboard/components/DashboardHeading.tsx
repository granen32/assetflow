"use client";
import { Plus } from "lucide-react";
import type { useDashboard } from "../controller/use-dashboard";
type DashboardHeadingProps = Pick<ReturnType<typeof useDashboard>, "memberId" | "nickname" | "sessionLoading" | "saving" | "openAccount" | "sessionError">;
export default function DashboardHeading({ memberId, nickname, sessionLoading, saving, openAccount, sessionError }: DashboardHeadingProps) {
  return (<div className="page-heading">
    <div>
      <div className="eyebrow">FINANCIAL OVERVIEW</div>
      <h1>{nickname ? `${nickname}님의 자산 현황` : "내 자산, 한눈에 관리하세요"}</h1>
      <p>자산의 흐름을 명확하게 파악하고 더 나은 재무 습관을 만들어 보세요.</p>
    </div>
    <button className="primary-button" disabled={sessionLoading || saving || !!sessionError} onClick={openAccount}>
      <Plus size={17} />{memberId !== null ? "새 계좌 추가" : "시작하기"}</button>
  </div>);
}
