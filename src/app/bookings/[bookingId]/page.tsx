"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PAYMENT_STATUS_CONFIG } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Calendar, MapPin, CreditCard, Users, ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import Link from "next/link";

export default function BookingDetailPage() {
  const params = useParams();
  const bookingId = params.bookingId as string;

  const booking = useQuery(api.bookings.getBooking, { bookingId: bookingId as any });
  const trip = useQuery(
    api.bookings.getTrip,
    booking ? { tripId: booking.tripId } : "skip"
  );
  const payments = useQuery(
    api.bookings.getPaymentsForBooking,
    bookingId ? { bookingId: bookingId as any } : "skip"
  );

  if (booking === undefined) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-gray-400">
          Loading booking details...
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
    { label: "Reserved", icon: Clock, done: true },
    { label: "Deposit Paid", icon: CheckCircle2, done: ["deposit_paid", "fully_paid", "completed"].includes(booking.status) },
    { label: "Fully Paid", icon: CheckCircle2, done: ["fully_paid", "completed"].includes(booking.status) },
    { label: "Confirmed", icon: CheckCircle2, done: booking.status === "completed" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/bookings" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to My Bookings
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {trip?.title ?? "Trip Booking"}
            </h1>
            <p className="text-gray-500 mt-1">Booking #{booking._id.slice(-8)}</p>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-gray-500">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(booking.totalAmount)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-gray-500">Paid</p>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(booking.amountPaid)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-gray-500">Balance Due</p>
              <p className={`text-2xl font-bold ${booking.balanceDue > 0 ? "text-orange-600" : "text-green-600"}`}>
                {formatCurrency(booking.balanceDue)}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Booking Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              {progressSteps.map((step, i) => (
                <div key={i} className="flex flex-col items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    step.done ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"
                  }`}>
                    <step.icon className="w-5 h-5" />
                  </div>
                  <p className={`text-xs mt-2 ${step.done ? "text-green-600 font-medium" : "text-gray-400"}`}>
                    {step.label}
                  </p>
                  {i < progressSteps.length - 1 && (
                    <div className={`h-0.5 w-full mt-5 -mb-7 ${
                      step.done && progressSteps[i + 1].done ? "bg-green-300" : "bg-gray-200"
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {trip && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Trip Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">{trip.destination}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">
                  {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" })
                    .format(new Date(trip.startDate))} —{" "}
                  {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" })
                    .format(new Date(trip.endDate))}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">{booking.seatsReserved} seat{booking.seatsReserved > 1 ? "s" : ""}</span>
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
            </CardContent>
          </Card>
        )}

        {booking.status === "pending" && booking.reservedUntil && (
          <Card className="mb-8 border-orange-200 bg-orange-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-orange-700">
                <Clock className="w-5 h-5" />
                <p className="font-medium">
                  Reservation expires at {new Date(booking.reservedUntil).toLocaleTimeString()}
                </p>
              </div>
              <p className="text-sm text-orange-600 mt-2">
                Complete your payment to confirm your booking. If payment is not received, your reservation will be released.
              </p>
            </CardContent>
          </Card>
        )}

        {payments && payments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Payment History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {payments.map((payment: any) => {
                  const statusConfig = PAYMENT_STATUS_CONFIG[payment.status as keyof typeof PAYMENT_STATUS_CONFIG];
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
                        {statusConfig && (
                          <p className={`text-xs font-medium ${statusConfig.color}`}>
                            {statusConfig.label}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}