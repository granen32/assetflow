"use client";
import { Activity, ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
export default function ReportsSidebar() {
  return (<aside className="report-nav">
    <Link href="/" className="report-brand">
      <Activity /> AssetFlow</Link>
    <span>INTERNAL CONSOLE</span>
    <Link href="/admin/errors" aria-current="page">
      <ShieldCheck size={18} /> 오류 분석 보고서</Link>
    <Link href="/">
      <ArrowLeft size={17} /> 자산 대시보드</Link>
    <p>서버 기록 기반 · 최근 30일 보관<br />테스트 오류는 실제 장애와 구분합니다.</p>
  </aside>);
}
