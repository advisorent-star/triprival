"use client";

import { useAction, useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@/components/safeClerk";
import { useSyncUser } from "@/components/useSyncUser";
import { Navbar } from "@/components/Navbar";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/ShareButton";
import { Calendar, MapPin, Users, CheckCircle, Clock, AlertCircle, ArrowLeft, Loader2, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function TripDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isSignedIn } = useUser();
  const dbUser = useSyncUser();
  const [seats, setSeats] = useState(1);
  const [isReserving, setIsReserving] = useState(false);

  const tripId = params.tripId as string;
  const trip = useQuery(api.bookings.getTrip, { tripId: tripId as any });

  const [showWaitlistForm, setShowWaitlistForm] = useState(false);
  const [waitlistSeats, setWaitlistSeats] = useState(1);
  const [isJoiningWaitlist, setIsJoiningWaitlist] = useState(false);
  const [waitlistJoined, setWaitlistJoined] = useState(false);

  const reserveSeat = useMutation(api.bookings.reserveSeat);
  const createOrder = useAction(api.payments.createRazorpayOrder);
  const joinWaitlist = useMutation(api.bookings.joinWaitlist);

  const handleReserve = async () => {
    if (!dbUser || !trip) return;
    setIsReserving(true);

    try {
      const { bookingId } = await reserveSeat({
        tripId: trip._id,
        userId: dbUser._id,
        seatsReserved: seats,
      });

      const order = await createOrder({ bookingId });

      const Razorpay = (window as any).Razorpay;
      const rzp = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "TripRival",
        description: `Booking for ${trip.title}`,
        handler: async function () {
          router.push(`/bookings/${bookingId}?payment=success`);
        },
        prefill: {
          name: dbUser.name,
          email: dbUser.email,
          contact: dbUser.phone,
        },
        theme: { color: "#f97316" },
      });

      rzp.on("payment.failed", function () {
        router.push(`/bookings/${bookingId}?payment=failed`);
      });

      rzp.open();
    } catch (error: any) {
      alert(error.message || "Failed to reserve seat. Please try again.");
    } finally {
      setIsReserving(false);
    }
  };

  const handleJoinWaitlist = async () => {
    if (!dbUser || !trip) return;
    setIsJoiningWaitlist(true);
    try {
      await joinWaitlist({
        tripId: trip._id,
        userId: dbUser._id,
        seatsRequested: waitlistSeats,
      });
      setWaitlistJoined(true);
      setShowWaitlistForm(false);
    } catch (error: any) {
      alert(error.message || "Failed to join waitlist.");
    } finally {
      setIsJoiningWaitlist(false);
    }
  };

  if (trip === undefined) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-gray-400">
          Loading trip details...
        </div>
      </div>
    );
  }

  if (trip === null) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Trip not found</h2>
          <p className="text-gray-500 mb-6">This trip may have been removed or the link is invalid.</p>
          <Link href="/trips" className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium">
            <ArrowLeft className="w-4 h-4" /> Browse all trips
          </Link>
        </div>
      </div>
    );
  }

  const spotsLeft = trip.availableSeats;
  const isSoldOut = spotsLeft === 0;
  const isAlmostFull = spotsLeft <= 5 && spotsLeft > 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => router.push("/trips")}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-orange-600 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Trips
        </button>

        {trip.imageUrl ? (
          <div
            className="h-64 rounded-xl bg-gray-200 bg-cover bg-center mb-6"
            style={{ backgroundImage: `url(${trip.imageUrl})` }}
          />
        ) : (
          <div className={`h-64 rounded-xl bg-gradient-to-br flex items-center justify-center mb-6 ${trip.region === "uttarakhand" ? "from-emerald-500 to-green-600" : "from-sky-500 to-indigo-600"}`}>
            <span className="text-white text-6xl font-bold opacity-30">
              {trip.destination.charAt(0)}
            </span>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-8">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{trip.title}</h1>

            <div className="flex items-center gap-2 mb-3">
              {trip.region && (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${trip.region === "uttarakhand" ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700"}`}>
                  {trip.region === "uttarakhand" ? "Uttarakhand" : "Himachal"}
                </span>
              )}
              {trip.category && (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${trip.category === "bachelor" ? "bg-orange-100 text-orange-700" : trip.category === "corporate" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}>
                  {trip.category.charAt(0).toUpperCase() + trip.category.slice(1)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-4 text-gray-500 mb-4">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" /> {trip.destination}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {formatDate(trip.startDate)} — {formatDate(trip.endDate)}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                {spotsLeft} of {trip.totalSeats} spots left
              </span>
            </div>

            {isAlmostFull && (
              <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 text-orange-700 px-4 py-2 rounded-lg mb-4 text-sm">
                <AlertCircle className="w-4 h-4" />
                Only {spotsLeft} spots remaining! Book now to secure your seat.
              </div>
            )}

            <p className="text-gray-700 mb-6 leading-relaxed">{trip.description}</p>

            {trip.itinerary && trip.itinerary.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">Itinerary</h2>
                <div className="space-y-3">
                  {trip.itinerary.map((day: any, i: number) => (
                    <div key={i} className="flex gap-3">
                      <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-700 text-sm font-semibold">
                        {day.day}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{day.title}</p>
                        <p className="text-sm text-gray-500">{day.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {trip.inclusions && trip.inclusions.length > 0 && (
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Inclusions</h2>
                <ul className="space-y-1">
                  {trip.inclusions.map((item: string, i: number) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {trip.exclusions && trip.exclusions.length > 0 && (
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Exclusions</h2>
                <ul className="space-y-1">
                  {trip.exclusions.map((item: string, i: number) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                      <span className="w-4 h-4 text-red-400 flex items-center justify-center text-lg">×</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="w-full md:w-80">
            <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-24">
              <p className="text-3xl font-bold text-gray-900 mb-1">
                {formatCurrency(trip.pricePerSeat)}
                <span className="text-base font-normal text-gray-500">/person</span>
              </p>
              <p className="text-sm text-gray-400 mb-6">
                Deposit to confirm: {formatCurrency(trip.depositAmount)}
              </p>

              {!isSoldOut && isSignedIn && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Number of seats
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSeats(Math.max(1, seats - 1))}
                      className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
                    >
                      −
                    </button>
                    <span className="text-xl font-semibold w-8 text-center">{seats}</span>
                    <button
                      onClick={() => setSeats(Math.min(spotsLeft, seats + 1))}
                      className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    Total: <span className="font-semibold text-gray-900">{formatCurrency(trip.pricePerSeat * seats)}</span>
                  </p>
                </div>
              )}

              {isSoldOut ? (
                waitlistJoined ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                    <Check className="w-5 h-5 text-green-600 mx-auto mb-1" />
                    <p className="text-sm font-medium text-green-800">You're on the waitlist!</p>
                    <p className="text-xs text-green-600 mt-1">We'll notify you when a spot opens up.</p>
                  </div>
                ) : showWaitlistForm ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Seats needed
                      </label>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setWaitlistSeats(Math.max(1, waitlistSeats - 1))}
                          className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
                        >
                          −
                        </button>
                        <span className="text-xl font-semibold w-8 text-center">{waitlistSeats}</span>
                        <button
                          onClick={() => setWaitlistSeats(waitlistSeats + 1)}
                          className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowWaitlistForm(false)}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleJoinWaitlist}
                        disabled={isJoiningWaitlist}
                        className="flex-1"
                      >
                        {isJoiningWaitlist ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Joining...
                          </span>
                        ) : (
                          `Join Waitlist`
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => setShowWaitlistForm(true)}
                  >
                    Sold Out — Join Waitlist
                  </Button>
                )
              ) : isSignedIn ? (
                <Button
                  className="w-full"
                  onClick={handleReserve}
                  disabled={isReserving}
                >
                  {isReserving ? "Reserving..." : `Reserve ${seats} Seat${seats > 1 ? "s" : ""}`}
                </Button>
              ) : (
                <p className="text-center text-sm text-gray-500">
                  Sign in to book this trip
                </p>
              )}

              <p className="text-xs text-gray-400 mt-4 text-center">
                <Clock className="w-3 h-3 inline mr-1" />
                Reservation held for 10 minutes after booking
              </p>

              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-2">Share this trip with friends</p>
                <ShareButton
                  url={typeof window !== "undefined" ? window.location.href : ""}
                  text={`🏔️ Check out this trip to ${trip.destination} on TripRival!`}
                  size="sm"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}