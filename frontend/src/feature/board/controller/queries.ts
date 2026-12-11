"use client";
import { boardApi } from "@/feature/board/board.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Member } from "@/feature/auth/types";
import { memberKey, sessionKey } from "@/core/query/client";

const boardKey = (id: number) => [...memberKey(id), "board"] as const;
type SavePost = { id?: number; title: string; body: string; version?: number };

export function useBoardData(memberId: number | null, page: number, deleted: boolean, historyId: number | null, historyPage: number) {
  const client = useQueryClient();
  const root = boardKey(memberId ?? 0);
  const list = useQuery({
    queryKey: [...root, "list", deleted, page],
    queryFn: ({ signal }) => boardApi.boardList(page, deleted, signal),
    enabled: memberId !== null,
  });
  const history = useQuery({
    queryKey: [...root, "history", historyId, historyPage],
    queryFn: ({ signal }) => boardApi.boardHistory(historyId!, historyPage, signal),
    enabled: memberId !== null && historyId !== null,
  });
  const refresh = async () => {
    if (memberId !== null && client.getQueryData<Member | null>(sessionKey)?.id === memberId) {
      await client.invalidateQueries({ queryKey: root });
    }
  };
  const open = useMutation({
    mutationFn: (id: number) => client.fetchQuery({
      queryKey: [...root, "detail", id],
      queryFn: ({ signal }) => boardApi.boardGet(id, signal),
      staleTime: 0,
    }),
  });
  const save = useMutation({
    mutationFn: (input: SavePost) => input.id !== undefined
      ? boardApi.boardUpdate(input.id, { title: input.title, body: input.body, version: input.version! })
      : boardApi.boardCreate({ title: input.title, body: input.body }),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: ({ id, version }: { id: number; version: number }) => boardApi.boardDelete(id, version), onSuccess: refresh });
  return { list, history, open, save, remove, refresh };
}
