"use client";

import { useAuth as useClerkAuth, useUser as useClerkUser, SignInButton as ClerkSignInButton, UserButton as ClerkUserButton } from "@clerk/nextjs";

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

const mockUser = {
  id: "dev-user-id",
  fullName: "Dev User",
  primaryEmailAddress: { emailAddress: "dev@triprival.local" },
  emailAddresses: [{ emailAddress: "dev@triprival.local" }],
  primaryPhoneNumber: null,
  phoneNumbers: [],
  imageUrl: "",
};

export function useAuth() {
  if (!clerkKey) {
    return { isSignedIn: true, isLoaded: true, userId: "dev-user-id", sessionId: "dev-session" };
  }
  return useClerkAuth();
}

export function useUser() {
  if (!clerkKey) {
    return { isSignedIn: true, isLoaded: true, user: mockUser };
  }
  return useClerkUser();
}

export function SignInButton(_props: Record<string, unknown>) {
  if (!clerkKey) {
    return null;
  }
  return <ClerkSignInButton {..._props} />;
}

export function UserButton() {
  if (!clerkKey) {
    return null;
  }
  return <ClerkUserButton />;
}
