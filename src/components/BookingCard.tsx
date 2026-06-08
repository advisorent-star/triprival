"use client";

import { BookingStatus, STATUS_CONFIG } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

type Booking = {
  _id: string;
  _creationTime: number;
  tripId: string;
  status: BookingStatus;
  seatsReserved: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  reservedUntil?: number;
};

type Trip = {
  _id: string;
  title: string;
  destination: string;
  startDate: number;
  endDate: number;
  pricePerSeat: number;
};

export function BookingCard({ booking, trip }: { booking: Booking; trip?: Trip }) {
  const config = STATUS_CONFIG[booking.status];

  return (
    <Link href={`/bookings/${booking._id}`}>
      <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="font-semibold text-gray-900 text-lg">
              {trip?.title ?? "Trip"}
            </h3>
            <p className="text-sm text-gray-500">{trip?.destination}</p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.color} ${config.bg}`}
          >
            {config.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-gray-500">Seats</p>
            <p className="font-medium text-gray-900">{booking.seatsReserved}</p>
          </div>
          <div>
            <p className="text-gray-500">Total</p>
            <p className="font-medium text-gray-900">
              {formatCurrency(booking.totalAmount)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Paid</p>
            <p className="font-medium text-green-600">
              {formatCurrency(booking.amountPaid)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Balance</p>
            <p className={`font-medium ${booking.balanceDue > 0 ? "text-orange-600" : "text-green-600"}`}>
              {formatCurrency(booking.balanceDue)}
            </p>
          </div>
        </div>

        {booking.status === "pending" && booking.reservedUntil && (
          <div className="mt-3 text-xs text-orange-600 font-medium">
            ⏰ Reservation expires {new Date(booking.reservedUntil).toLocaleTimeString()}
          </div>
        )}
      </div>
    </Link>
  );
}