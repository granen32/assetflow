import { mutate } from "../../core/api/http.ts";
import type { Member } from "./types";

export const profileApi = {
  updateNickname: (nickname: string) => mutate<Member>("/members/me", "PATCH", { nickname }),
};
