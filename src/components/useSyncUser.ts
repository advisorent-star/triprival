"use client";

import { useUser } from "@/components/safeClerk";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect } from "react";

export function useSyncUser() {
  const { user, isLoaded } = useUser();
  const createOrUpdateUser = useMutation(api.bookings.createOrUpdateUser);
  const dbUser = useQuery(
    api.bookings.getUserByClerkId,
    user ? { clerkId: user.id } : "skip"
  );

  useEffect(() => {
    if (!isLoaded || !user) return;
    if (dbUser === undefined) return;
    if (dbUser === null) {
      createOrUpdateUser({
        clerkId: user.id,
        name: user.fullName ?? user.emailAddresses[0]?.emailAddress ?? "User",
        email: user.emailAddresses[0]?.emailAddress ?? "",
        phone: user.phoneNumbers[0]?.phoneNumber?.replace(/^\+91/, ""),
      });
    }
  }, [isLoaded, user, dbUser, createOrUpdateUser]);

  return dbUser;
}