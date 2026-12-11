"use client";
import Link from "next/link";
import { ArrowUpRight, BarChart3, LayoutDashboard, ShieldCheck, Wallet } from "lucide-react";
import type { useDashboard } from "../controller/use-dashboard";
type DashboardSidebarProps = Pick<ReturnType<typeof useDashboard>, "member">;
export default function DashboardSidebar({ member }: DashboardSidebarProps) {
  return (<aside className="sidebar">
    <div className="brand">
      <span className="brand-icon">
        <BarChart3 size={22} strokeWidth={2.6} />
      </span>
      <span>Asset<span className="brand-accent">Flow</span>
      </span>
    </div>
    <div className="nav-caption">WORKSPACE</div>
    <nav className="nav-list" aria-label="주 메뉴">
      <Link className="nav-item active" href="#dashboard">
        <LayoutDashboard size={19} /> 대시보드</Link>
      <Link className="nav-item" href="#accounts">
        <Wallet size={19} /> 내 계좌</Link>
      <Link className="nav-item" href="#transactions">
        <ArrowUpRight size={19} /> 거래 내역</Link>
      <Link className="nav-item" href="#analysis">
        <BarChart3 size={19} /> 월별 요약</Link>
      <Link className="nav-item" href="/board">
        <LayoutDashboard size={19} /> 내부 게시판</Link>
      {member?.role === "ADMIN" && <Link className="nav-item" href="/admin/errors">
        <ShieldCheck size={19} /> 오류 검증 어드민</Link>}
    </nav>
    <div className="sidebar-bottom">
      <div className="learning-badge">
        <ShieldCheck size={18} />
        <div>
          <b>개인 자산 관리</b>
          <small>수입·지출·이체를 한눈에</small>
        </div>
      </div>
      <p>AssetFlow v0.1.0</p>
    </div>
  </aside>);
}
