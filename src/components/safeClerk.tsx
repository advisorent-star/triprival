"use client";

import { useAuth as useClerkAuth, useUser as useClerkUser, SignInButton as ClerkSignInButton, UserButton as ClerkUserButton } from "@clerk/nextjs";

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export function useAuth() {
  if (!clerkKey) {
    return { isSignedIn: false, isLoaded: true, userId: null, sessionId: null };
  }
  return useClerkAuth();
}

export function useUser() {
  if (!clerkKey) {
    return { isSignedIn: false, isLoaded: true, user: null };
  }
  return useClerkUser();
}

export function SignInButton(props: { mode?: string; children?: React.ReactNode }) {
  if (!clerkKey) {
    return (
      <a href="#" className="text-orange-600 hover:text-orange-700 font-medium text-sm">
        Sign In
      </a>
    );
  }
  return <ClerkSignInButton {...props} />;
}

export function UserButton() {
  if (!clerkKey) {
    return null;
  }
  return <ClerkUserButton />;
}