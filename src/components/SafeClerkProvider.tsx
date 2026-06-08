"use client";

import { ReactNode } from "react";

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export async function SafeClerkProvider({ children }: { children: ReactNode }) {
  if (!clerkKey) {
    return <>{children}</>;
  }

  const { ClerkProvider } = await import("@clerk/nextjs");
  return <ClerkProvider>{children}</ClerkProvider>;
}