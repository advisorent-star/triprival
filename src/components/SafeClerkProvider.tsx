"use client";

import { ReactNode } from "react";

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export function SafeClerkProvider({ children }: { children: ReactNode }) {
  if (!clerkKey) {
    return <>{children}</>;
  }

  try {
    const ClerkProvider = require("@clerk/nextjs").ClerkProvider;
    return <ClerkProvider>{children}</ClerkProvider>;
  } catch {
    return <>{children}</>;
  }
}
