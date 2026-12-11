"use client";
import { CircleHelp } from "lucide-react";
import type { useDashboard } from "../controller/use-dashboard";
type DemoBannerProps = Pick<ReturnType<typeof useDashboard>, "member" | "sessionLoading" | "saving" | "startDemo" | "sessionError">;
export default function DemoBanner({ member, sessionLoading, saving, startDemo, sessionError }: DemoBannerProps) {
  return (<div className="demo-banner">
    <CircleHelp size={18} />
    <span>
      <b>가상 자산 관리 포트폴리오</b> — 실제 은행·결제와 연결되지 않습니다. 기록한 거래로 잔액을 계산합니다.</span>{!member && <button className="outline-button" disabled={sessionLoading || saving || !!sessionError} onClick={() => void startDemo()}>{saving ? "준비 중..." : "데모 체험하기"}</button>}</div>);
}
