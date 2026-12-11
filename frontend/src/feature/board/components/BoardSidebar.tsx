"use client";
import Link from "next/link";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import type { useBoard } from "../controller/use-board";
type BoardSidebarProps = Pick<ReturnType<typeof useBoard>, "member">;
export default function BoardSidebar({ member }: BoardSidebarProps) {
  return (<aside className="board-sidebar">
    <Link className="board-logo" href="/">AssetFlow</Link>
    <span>WORKSPACE</span>
    <Link href="/">
      <ArrowLeft size={17} /> 자산 대시보드</Link>
    <Link href="/board" aria-current="page">
      <FileText size={17} /> 내부 게시판</Link>{member?.role === "ADMIN" && <Link href="/admin/errors">
        <ShieldCheck size={17} /> 오류 검증 어드민</Link>}<p>작성자·관리자 권한으로<br />안전하게 공유하는 업무 기록</p>
  </aside>);
}
