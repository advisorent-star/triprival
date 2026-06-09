"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Navbar } from "@/components/Navbar";
import { BookingCard } from "@/components/BookingCard";
import { useUser } from "@/components/safeClerk";
import { useSyncUser } from "@/components/useSyncUser";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CalendarDays } from "lucide-react";

export default function BookingsPage() {
  const { isSignedIn } = useUser();
  const dbUser = useSyncUser();

  const bookings = useQuery(
    api.bookings.getMyBookings,
    dbUser ? { userId: dbUser._id } : "skip"
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
            <p className="text-gray-500 mt-1">
              Track your trip reservations and payments in real-time
            </p>
          </div>
          <Link href="/">
            <Button className="gap-1.5">
              <CalendarDays className="w-4 h-4" />
              Browse Trips
            </Button>
          </Link>
        </div>

        {!isSignedIn && (
          <div className="text-center py-12">
            <p className="text-gray-500">Sign in to view your bookings</p>
          </div>
        )}

        {isSignedIn && bookings === undefined && (
          <div className="text-center py-12 text-gray-400">Loading bookings...</div>
        )}

        {isSignedIn && bookings && bookings.length === 0 && (
          <div className="text-center py-12">
            <CalendarDays className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-2">No bookings yet</p>
            <Link href="/">
              <Button variant="outline">Browse Trips</Button>
            </Link>
          </div>
        )}

        {isSignedIn && bookings && bookings.length > 0 && (
          <div className="space-y-4">
            {bookings.map((booking: any) => (
              <BookingCard key={booking._id} booking={booking} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}