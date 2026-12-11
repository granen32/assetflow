import { mutate } from "../../core/api/http.ts";

export const passwordApi = {
  changePassword: (currentPassword: string, newPassword: string) => mutate<void>("/auth/password", "PATCH", { currentPassword, newPassword }),
};
