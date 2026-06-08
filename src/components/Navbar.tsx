"use client";

import { useUser, UserButton, SignInButton } from "@clerk/nextjs";
import Link from "next/link";
import { useSyncUser } from "./useSyncUser";
import { Button } from "@/components/ui/button";
import { Mountain, Compass, Ticket } from "lucide-react";

export function Navbar() {
  const { isSignedIn, isLoaded } = useUser();
  useSyncUser();

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg flex items-center justify-center shadow-md">
              <Mountain className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-extrabold text-gray-900 leading-tight">
                Trip<span className="text-orange-500">Rival</span>
              </span>
              <span className="text-[10px] font-medium text-gray-400 leading-none tracking-wider uppercase">
                Mountains await
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-6">
            {isSignedIn && (
              <>
                <Link
                  href="/trips"
                  className="flex items-center gap-1.5 text-gray-600 hover:text-orange-600 font-medium transition-colors text-sm"
                >
                  <Compass className="w-4 h-4" />
                  Trips
                </Link>
                <Link
                  href="/bookings"
                  className="flex items-center gap-1.5 text-gray-600 hover:text-orange-600 font-medium transition-colors text-sm"
                >
                  <Ticket className="w-4 h-4" />
                  My Bookings
                </Link>
              </>
            )}
            {isLoaded && (
              <div className="flex items-center gap-3">
                {isSignedIn ? (
                  <UserButton />
                ) : (
                  <SignInButton mode="modal">
                    <Button className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-md">
                      Sign In
                    </Button>
                  </SignInButton>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}