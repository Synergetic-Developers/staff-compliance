"use client";

import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-canvas">
      <Navbar />
      <main className="mx-auto w-full max-w-[1248px] px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-8 sm:px-6 sm:pt-12 lg:pb-16">
        {children}
      </main>
    </div>
  );
}
