"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Navbar } from "@/components/Navbar";
import { useUser, SignInButton } from "@/components/safeClerk";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Route,
  Users,
  Ticket,
  IndianRupee,
  Layers,
  Clock,
  Loader2,
} from "lucide-react";

type AdminTab = "overview" | "trips" | "bookings" | "users";

const statCards = [
  { key: "totalTrips", label: "Total Trips", icon: Route, color: "bg-blue-500" },
  { key: "totalUsers", label: "Total Users", icon: Users, color: "bg-green-500" },
  { key: "totalBookings", label: "Bookings", icon: Ticket, color: "bg-purple-500" },
  { key: "totalRevenue", label: "Revenue", icon: IndianRupee, color: "bg-orange-500", isCurrency: true },
  { key: "totalGroups", label: "Groups", icon: Layers, color: "bg-teal-500" },
  { key: "totalWaitlist", label: "Waitlisted", icon: Clock, color: "bg-rose-500" },
];

const tripStatusStyles: Record<string, { bg: string; text: string }> = {
  draft: { bg: "bg-gray-100", text: "text-gray-600" },
  open: { bg: "bg-green-100", text: "text-green-700" },
  closed: { bg: "bg-yellow-100", text: "text-yellow-700" },
  completed: { bg: "bg-blue-100", text: "text-blue-700" },
  cancelled: { bg: "bg-red-100", text: "text-red-700" },
};

const bookingStatusStyles: Record<string, { bg: string; text: string }> = {
  pending: { bg: "bg-yellow-100", text: "text-yellow-700" },
  deposit_paid: { bg: "bg-blue-100", text: "text-blue-700" },
  fully_paid: { bg: "bg-green-100", text: "text-green-700" },
  waitlisted: { bg: "bg-orange-100", text: "text-orange-700" },
  cancelled: { bg: "bg-red-100", text: "text-red-700" },
  completed: { bg: "bg-emerald-100", text: "text-emerald-700" },
};

export default function AdminPage() {
  const { isSignedIn } = useUser();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  const stats = useQuery(api.admin.getDashboardStats);
  const allTrips = useQuery(api.admin.getAllTrips);
  const allBookings = useQuery(api.admin.getAllBookings);
  const allUsers = useQuery(api.admin.getAllUsers);

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="w-10 h-10 text-orange-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Admin Dashboard</h1>
          <p className="text-gray-500 text-lg mb-8 max-w-md mx-auto">
            Sign in with an admin account to manage the platform.
          </p>
          <SignInButton mode="modal">
            <Button size="lg" className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-lg shadow-orange-500/20 rounded-xl px-8">
              Sign In
            </Button>
          </SignInButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-500 mt-1">Platform overview and management</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6 border-b border-gray-200">
          {(["overview", "trips", "bookings", "users"] as AdminTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-all capitalize ${
                activeTab === tab
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {stats && activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {statCards.map((card) => {
                const Icon = card.icon;
                const value = (stats as any)[card.key] ?? 0;
                return (
                  <div key={card.key} className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 ${card.color} rounded-lg flex items-center justify-center`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                      {card.isCurrency ? formatCurrency(value) : value}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{card.label}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Trips by Status</h3>
                <div className="space-y-3">
                  {Object.entries(stats.tripStatusCounts).map(([status, count]) => {
                    const style = tripStatusStyles[status] ?? { bg: "bg-gray-100", text: "text-gray-600" };
                    return (
                      <div key={status} className="flex items-center justify-between">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${style.bg} ${style.text}`}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </span>
                        <span className="text-sm font-semibold text-gray-900">{count as number}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Bookings by Status</h3>
                <div className="space-y-3">
                  {Object.entries(stats.bookingStatusCounts).map(([status, count]) => {
                    const style = bookingStatusStyles[status] ?? { bg: "bg-gray-100", text: "text-gray-600" };
                    return (
                      <div key={status} className="flex items-center justify-between">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${style.bg} ${style.text}`}>
                          {status.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                        </span>
                        <span className="text-sm font-semibold text-gray-900">{count as number}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "trips" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {allTrips === undefined ? (
              <div className="text-center py-12 text-gray-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading trips...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Title</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Destination</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Price</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Bookings</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {allTrips.map((trip: any) => {
                      const style = tripStatusStyles[trip.status] ?? { bg: "bg-gray-100", text: "text-gray-600" };
                      return (
                        <tr key={trip._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-900">{trip.title}</td>
                          <td className="px-4 py-3 text-gray-600">{trip.destination}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${style.bg} ${style.text}`}>
                              {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-gray-900">{formatCurrency(trip.pricePerSeat)}</td>
                          <td className="px-4 py-3 text-right">
                            <span className="font-medium">{trip.confirmedBookings}</span>
                            <span className="text-gray-400 text-xs ml-1">/ {trip.totalBookings}</span>
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(trip.totalRevenue)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "bookings" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {allBookings === undefined ? (
              <div className="text-center py-12 text-gray-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading bookings...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">User</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Trip</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Seats</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Amount</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {allBookings.map((b: any) => {
                      const style = bookingStatusStyles[b.status] ?? { bg: "bg-gray-100", text: "text-gray-600" };
                      return (
                        <tr key={b._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900">{b.userName}</div>
                            <div className="text-xs text-gray-400">{b.userEmail}</div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">{b.tripTitle}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${style.bg} ${style.text}`}>
                              {b.status.split("_").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-gray-900">{b.seatsReserved}</td>
                          <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(b.amountPaid)}</td>
                          <td className="px-4 py-3 text-right text-gray-500 text-xs">
                            {b._creationTime ? formatDate(b._creationTime) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "users" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {allUsers === undefined ? (
              <div className="text-center py-12 text-gray-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading users...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Bookings</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {allUsers.map((u: any) => (
                      <tr key={u._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 text-sm font-semibold">
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-gray-900">{u.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            u.role === "admin" ? "bg-purple-100 text-purple-700" :
                            u.role === "organizer" ? "bg-orange-100 text-orange-700" :
                            "bg-gray-100 text-gray-600"
                          }`}>
                            {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-gray-900">{u.totalBookings}</td>
                        <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(u.totalSpent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
