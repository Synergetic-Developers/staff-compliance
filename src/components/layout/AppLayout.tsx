"use client";

import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto w-full max-w-[1248px] px-4 pb-12 pt-8 sm:px-6 sm:pt-12 lg:pb-16">
        {children}
      </main>
    </div>
  );
}
