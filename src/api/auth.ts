import { api } from "@/api/client";
import type { ForceResetPasswordInput } from "@/schemas/auth";

export const forceResetPassword = (input: ForceResetPasswordInput) =>
  api<{ status: boolean; message: string }>("/auth/force-reset", {
    method: "POST",
    body: JSON.stringify(input),
  });
