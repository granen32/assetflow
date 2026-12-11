import { request, mutate } from "../../core/api/http.ts";
import type { BoardPage, BoardItem, BoardDetail, BoardHistory } from "./types";

export const boardApi = {
  boardList: (page = 0, deleted = false, signal?: AbortSignal) => request<BoardPage<BoardItem>>(`/board/posts?page=${page}&deleted=${deleted}`, { signal }),
  boardGet: (id: number, signal?: AbortSignal) => request<BoardDetail>(`/board/posts/${id}`, { signal }),
  boardCreate: (body: {title:string;body:string}) => mutate<BoardDetail>("/board/posts", "POST", body),
  boardUpdate: (id: number, body: {title:string;body:string;version:number}) => mutate<BoardDetail>(`/board/posts/${id}`, "PATCH", body),
  boardDelete: (id: number, version: number) => mutate<void>(`/board/posts/${id}?version=${version}`, "DELETE"),
  boardHistory: (id: number, page = 0, signal?: AbortSignal) => request<BoardPage<BoardHistory>>(`/board/posts/${id}/history?page=${page}`, { signal }),
};
