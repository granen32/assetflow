"use client";
import { Plus } from "lucide-react";
import type { useBoard } from "../controller/use-board";
type BoardHeaderProps = Pick<ReturnType<typeof useBoard>, "startPost" | "member" | "busy">;
export default function BoardHeader({ startPost, member, busy }: BoardHeaderProps) {
  return (<header className="board-heading">
    <div>
      <p className="eyebrow">TEAM WORKSPACE / COMMUNITY</p>
      <h1>함께 남기는 업무 기록</h1>
      <p>소식과 질문을 공유하고, 변경된 내용은 이력으로 확인하세요.</p>
    </div>
    <button className="primary-button" disabled={!member || busy} onClick={startPost}>
      <Plus size={17} /> 글 작성</button>
  </header>);
}
