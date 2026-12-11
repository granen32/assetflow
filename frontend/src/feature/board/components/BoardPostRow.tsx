"use client";

import { FileText } from "lucide-react";
import type { BoardItem } from "../types";

type BoardPostRowProps = {
  post: BoardItem;
  deleted: boolean;
  busy: boolean;
  onOpen: (id: number) => Promise<void>;
  onHistory: (id: number) => void;
};

export default function BoardPostRow({ post, deleted, busy, onOpen, onHistory }: BoardPostRowProps) {
  const open = () => deleted ? onHistory(post.id) : void onOpen(post.id);
  return <article className="board-row">
    <div className="board-row-icon"><FileText size={20} /></div>
    <div>
      <button className="board-title" disabled={busy} onClick={open}>{post.title}</button>
      <p>{post.authorName} <span>·</span> {new Date(post.updatedAt).toLocaleString("ko-KR")} <span>·</span> #{post.id}</p>
    </div>
    <button className="outline-button" disabled={busy} onClick={open}>{deleted ? "변경 이력" : "상세 보기"}</button>
  </article>;
}
