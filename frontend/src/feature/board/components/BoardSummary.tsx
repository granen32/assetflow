"use client";
import type { useBoard } from "../controller/use-board";
type BoardSummaryProps = Pick<ReturnType<typeof useBoard>, "member" | "deleted" | "list">;
export default function BoardSummary({ member, deleted, list }: BoardSummaryProps) {
  return (<section className="board-summary">
    <article>
      <span>{deleted ? "조회 가능한 삭제 글" : "전체 게시글"}</span>
      <strong>{list?.totalElements ?? "—"}</strong>
    </article>
    <article>
      <span>내 계정</span>
      <strong>{member?.nickname ?? "로그인 필요"}</strong>
    </article>
    <article>
      <span>기록 정책</span>
      <strong>작성 · 수정 · 삭제</strong>
      <small>변경 이력 보관</small>
    </article>
  </section>);
}
