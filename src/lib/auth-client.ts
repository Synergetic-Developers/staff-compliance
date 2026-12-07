"use client";

import { adminClient, customSessionClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "@/lib/auth";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  plugins: [adminClient(), customSessionClient<typeof auth>()],
});

export const { useSession, signIn, signUp, signOut } = authClient;
