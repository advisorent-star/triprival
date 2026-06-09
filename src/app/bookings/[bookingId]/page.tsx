"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PAYMENT_STATUS_CONFIG } from "@/lib/constants";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Calendar, MapPin, CreditCard, Users, ArrowLeft, CheckCircle2, Clock,
  Share2, AlertCircle, Truck, Mountain, Phone, MessageCircle, ChevronRight,
  Loader2,
} from "lucide-react";
import Link from "next/link";

export default function BookingDetailPage() {
  const params = useParams();
  const bookingId = params.bookingId as string;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const booking = useQuery(api.bookings.getBooking, { bookingId: bookingId as any });
  const trip = useQuery(
    api.bookings.getTrip,
    booking ? { tripId: booking.tripId } : "skip"
  );
  const payments = useQuery(
    api.bookings.getPaymentsForBooking,
    bookingId ? { bookingId: bookingId as any } : "skip"
  );

  const cancelBooking = useMutation(api.bookings.cancelBooking);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  const cancellableStatuses = ["pending", "deposit_paid", "fully_paid"];
  const canCancel = booking && cancellableStatuses.includes(booking.status);
  const isCancelledOrRefunding = booking && ["cancelled", "refund_init"].includes(booking.status);

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await cancelBooking({
        bookingId: bookingId as any,
        reason: cancelReason.trim() || undefined,
      });
      setShowCancelDialog(false);
    } catch (error: any) {
      alert(error.message || "Failed to cancel booking.");
    } finally {
      setIsCancelling(false);
    }
  };

  const shareBooking = () => {
    if (typeof window !== "undefined" && trip) {
      const text = `🏔️ I'm going to ${trip.title} on TripRival! Track my booking here:`;
      const url = `${window.location.origin}/bookings/${bookingId}`;
      if (navigator.share) {
        navigator.share({ title: trip.title, text, url }).catch(() => {});
      } else {
        navigator.clipboard.writeText(`${text} ${url}`);
      }
    }
  };

  const shareWhatsApp = () => {
    if (typeof window !== "undefined" && trip) {
      const text = encodeURIComponent(`🏔️ I'm going to ${trip.title} on TripRival! Track my booking here: ${window.location.origin}/bookings/${bookingId}`);
      window.open(`https://wa.me/?text=${text}`, "_blank");
    }
  };

  if (booking === undefined) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-gray-400">
          <div className="inline-flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
            Loading booking details...
          </div>
        </div>
      </div>
    );
  }

  if (booking === null) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking not found</h2>
          <p className="text-gray-500 mb-6">This booking may have been removed or the link is invalid.</p>
          <Link href="/bookings" className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  const progressSteps = [
    { label: "Reserved", icon: Clock, done: true, active: booking.status === "pending" },
    { label: "Deposit Paid", icon: CreditCard, done: ["deposit_paid", "fully_paid", "completed"].includes(booking.status), active: booking.status === "deposit_paid" },
    { label: "Fully Paid", icon: CheckCircle2, done: ["fully_paid", "completed"].includes(booking.status), active: booking.status === "fully_paid" },
    { label: "Trip Day", icon: Mountain, done: booking.status === "completed", active: false },
  ];

  const timeRemaining = booking.reservedUntil ? Math.max(0, booking.reservedUntil - now) : 0;
  const minutesRemaining = Math.floor(timeRemaining / 60000);
  const secondsRemaining = Math.floor((timeRemaining % 60000) / 1000);
  const isExpired = timeRemaining <= 0 && booking.status === "pending";

  const statusMessages: Record<string, { icon: React.ReactNode; title: string; description: string; color: string }> = {
    pending: {
      icon: <Clock className="w-5 h-5" />,
      title: "Awaiting Payment",
      description: "Your seat is reserved. Complete the deposit to confirm your spot.",
      color: "border-yellow-300 bg-yellow-50 text-yellow-800",
    },
    deposit_paid: {
      icon: <CreditCard className="w-5 h-5" />,
      title: "Deposit Confirmed",
      description: "Your deposit is confirmed! Pay the remaining balance before the trip.",
      color: "border-blue-300 bg-blue-50 text-blue-800",
    },
    fully_paid: {
      icon: <CheckCircle2 className="w-5 h-5" />,
      title: "Fully Paid — You're All Set!",
      description: "Your booking is confirmed. We'll send you trip details and coordination info closer to the date.",
      color: "border-green-300 bg-green-50 text-green-800",
    },
    completed: {
      icon: <CheckCircle2 className="w-5 h-5" />,
      title: "Trip Completed",
      description: "Hope you had an amazing trip! Leave a review and plan your next adventure.",
      color: "border-emerald-300 bg-emerald-50 text-emerald-800",
    },
    cancelled: {
      icon: <AlertCircle className="w-5 h-5" />,
      title: "Booking Cancelled",
      description: "This booking has been cancelled. If a refund is due, it will be processed within 5-7 business days.",
      color: "border-red-300 bg-red-50 text-red-800",
    },
    waitlisted: {
      icon: <Users className="w-5 h-5" />,
      title: "On Waitlist",
      description: "You're on the waitlist. We'll notify you if a spot opens up.",
      color: "border-orange-300 bg-orange-50 text-orange-800",
    },
    refund_init: {
      icon: <CreditCard className="w-5 h-5" />,
      title: "Refund Processing",
      description: "Your refund is being processed. This typically takes 5-7 business days.",
      color: "border-purple-300 bg-purple-50 text-purple-800",
    },
  };

  const currentStatus = statusMessages[booking.status] ?? statusMessages.pending;

  const daysUntilTrip = trip ? Math.max(0, Math.ceil((trip.startDate - Date.now()) / (1000 * 60 * 60 * 24))) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-2">
          <Link href="/bookings" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back to My Bookings
          </Link>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={shareWhatsApp} className="gap-1.5 rounded-lg text-green-600 border-green-200 hover:bg-green-50">
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </Button>
            <Button variant="outline" size="sm" onClick={shareBooking} className="gap-1.5 rounded-lg">
              <Share2 className="w-4 h-4" /> Share
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {trip?.title ?? "Trip Booking"}
            </h1>
            <p className="text-gray-500 mt-0.5">Booking #{booking._id.slice(-8)}</p>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        <div className={`rounded-xl border p-4 mb-6 ${currentStatus.color}`}>
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{currentStatus.icon}</div>
            <div className="flex-1">
              <p className="font-semibold">{currentStatus.title}</p>
              <p className="text-sm opacity-80 mt-0.5">{currentStatus.description}</p>
            </div>
            {booking.status === "pending" && booking.reservedUntil && timeRemaining > 0 && (
              <div className="text-right">
                <p className="text-xs opacity-70">Reservation expires in</p>
                <p className="text-lg font-bold font-mono">
                  {String(minutesRemaining).padStart(2, "0")}:{String(secondsRemaining).padStart(2, "0")}
                </p>
              </div>
            )}
          </div>
        </div>

        {isExpired && (
          <div className="rounded-xl border border-red-300 bg-red-50 text-red-800 p-4 mb-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <p className="font-semibold">Reservation Expired</p>
            </div>
            <p className="text-sm mt-1 opacity-80">Your 10-minute reservation window has expired. Please create a new booking to reserve a seat.</p>
            {trip && (
              <Link href={`/trips/${trip._id}`}>
                <Button className="mt-3 bg-red-600 hover:bg-red-700 text-white rounded-lg" size="sm">
                  Book Again
                </Button>
              </Link>
            )}
          </div>
        )}

        {daysUntilTrip !== null && daysUntilTrip > 0 && ["deposit_paid", "fully_paid"].includes(booking.status) && (
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-xl p-5 mb-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium opacity-90">Your trip starts in</p>
                <p className="text-3xl font-bold mt-1">{daysUntilTrip} day{daysUntilTrip !== 1 ? "s" : ""}</p>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center">
                <Mountain className="w-8 h-8" />
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(booking.totalAmount)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Paid</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(booking.amountPaid)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Balance Due</p>
            <p className={`text-2xl font-bold mt-1 ${booking.balanceDue > 0 ? "text-orange-600" : "text-green-600"}`}>
              {booking.balanceDue > 0 ? formatCurrency(booking.balanceDue) : "₹0"}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Booking Progress</h2>
          <div className="relative">
            {progressSteps.map((step, i) => (
              <div key={i} className="flex items-start gap-4 pb-6 last:pb-0">
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    step.active ? "bg-orange-100 text-orange-600 ring-2 ring-orange-300" :
                    step.done ? "bg-green-100 text-green-600" :
                    "bg-gray-100 text-gray-400"
                  }`}>
                    <step.icon className="w-5 h-5" />
                  </div>
                  {i < progressSteps.length - 1 && (
                    <div className={`w-0.5 h-6 mt-1 ${step.done ? "bg-green-200" : "bg-gray-200"}`} />
                  )}
                </div>
                <div className="pt-1.5">
                  <p className={`font-medium ${step.done || step.active ? "text-gray-900" : "text-gray-400"}`}>
                    {step.label}
                    {step.active && <span className="text-orange-600 text-xs ml-1.5">● Current</span>}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {trip && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Trip Details</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-orange-400" />
                <span className="text-gray-600">{trip.destination}</span>
                {trip.region && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${trip.region === "uttarakhand" ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700"}`}>
                    {trip.region === "uttarakhand" ? "Uttarakhand" : "Himachal"}
                  </span>
                )}
                {trip.category && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${trip.category === "bachelor" ? "bg-orange-100 text-orange-700" : trip.category === "corporate" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}>
                    {trip.category.charAt(0).toUpperCase() + trip.category.slice(1)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-orange-400" />
                <span className="text-gray-600">
                  {formatDateTime(trip.startDate)} — {formatDateTime(trip.endDate)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-orange-400" />
                <span className="text-gray-600">{booking.seatsReserved} seat{booking.seatsReserved > 1 ? "s" : ""} booked</span>
                <span className="text-gray-400">·</span>
                <span className="text-gray-500">{trip.availableSeats} spots left</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Price per seat</span>
                <span className="font-medium">{formatCurrency(trip.pricePerSeat)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Seats booked</span>
                <span className="font-medium">× {booking.seatsReserved}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold border-t pt-2">
                <span>Total</span>
                <span>{formatCurrency(booking.totalAmount)}</span>
              </div>
            </div>

            {trip.imageUrl && (
              <div
                className="h-40 rounded-lg bg-gray-200 bg-cover bg-center mt-4"
                style={{ backgroundImage: `url(${trip.imageUrl})` }}
              />
            )}
          </div>
        )}

        {["deposit_paid", "fully_paid"].includes(booking.status) && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Trip Coordination</h2>
            <p className="text-sm text-gray-500 mb-4">What to expect as your trip approaches</p>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">WhatsApp Group</p>
                  <p className="text-xs text-gray-500">We'll add you to a trip coordination group 48 hours before departure</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Live Tracking</p>
                  <p className="text-xs text-gray-500">Track your bus/vehicle in real-time on the day of the trip</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Emergency Support</p>
                  <p className="text-xs text-gray-500">24/7 support line activated 24 hours before your trip</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {isCancelledOrRefunding && booking.cancelledAt && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Cancellation Details</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-red-400" />
                <span className="text-gray-600">Cancelled on: {formatDateTime(booking.cancelledAt)}</span>
              </div>
              {booking.cancellationReason && (
                <div className="flex items-start gap-2 text-sm">
                  <MessageCircle className="w-4 h-4 text-gray-400 mt-0.5" />
                  <span className="text-gray-600">Reason: {booking.cancellationReason}</span>
                </div>
              )}
              {booking.refundAmount != null && booking.refundAmount > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <CreditCard className="w-4 h-4 text-purple-400" />
                  <span className="text-gray-600">
                    Refund amount: <span className="font-semibold text-purple-700">{formatCurrency(booking.refundAmount)}</span>
                  </span>
                </div>
              )}
              {booking.status === "refund_init" && (
                <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <p className="text-sm text-purple-800 font-medium">Refund Being Processed</p>
                  <p className="text-xs text-purple-600 mt-1">Refunds typically take 5–7 business days to reflect in your account.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {canCancel && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Cancel Booking</h2>
            <p className="text-sm text-gray-500 mb-4">
              {booking.amountPaid > 0
                ? "Cancelling will initiate a refund for the amount paid. This action cannot be undone."
                : "Cancel your booking and free up your seat. This action cannot be undone."}
            </p>

            {!showCancelDialog ? (
              <Button
                variant="outline"
                onClick={() => setShowCancelDialog(true)}
                className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 gap-1.5 rounded-xl"
              >
                Cancel Booking
              </Button>
            ) : (
              <div className="space-y-4 p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm font-medium text-red-800">
                  Are you sure you want to cancel this booking?
                </p>
                {booking.amountPaid > 0 && (
                  <p className="text-xs text-red-600">
                    A refund of {formatCurrency(booking.amountPaid)} will be initiated.
                  </p>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason (optional)
                  </label>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Let us know why you're cancelling..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    rows={2}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCancelDialog(false);
                      setCancelReason("");
                    }}
                    className="flex-1 rounded-xl"
                  >
                    Keep Booking
                  </Button>
                  <Button
                    onClick={handleCancel}
                    disabled={isCancelling}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl"
                  >
                    {isCancelling ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Cancelling...
                      </span>
                    ) : (
                      "Yes, Cancel"
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {payments && payments.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Payment History
            </h2>
            <div className="space-y-4">
              {payments.map((payment: any) => {
                const psc = PAYMENT_STATUS_CONFIG[payment.status as keyof typeof PAYMENT_STATUS_CONFIG];
                return (
                  <div key={payment._id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="font-medium text-gray-900">
                        {payment.installmentNumber === 1 ? "Deposit" : `Installment ${payment.installmentNumber}`}
                      </p>
                      <p className="text-xs text-gray-400">{formatDateTime(payment._creationTime)}</p>
                      {payment.method && (
                        <p className="text-xs text-gray-500 mt-0.5">via {payment.method}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{formatCurrency(payment.amount)}</p>
                      {psc && (
                        <p className={`text-xs font-medium ${psc.color}`}>{psc.label}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {booking.groupId && (
          <div className="mt-4">
            <Link
              href={`/groups/${booking.groupId}`}
              className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-4 hover:border-orange-300 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">View Group</p>
                  <p className="text-xs text-gray-500">See your group details and coordinate with members</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}