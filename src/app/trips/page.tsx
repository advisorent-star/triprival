"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Navbar } from "@/components/Navbar";
import { SignInButton, useAuth } from "@/components/safeClerk";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin, ArrowRight } from "lucide-react";

type Region = "all" | "uttarakhand" | "himachal";
type Category = "all" | "bachelor" | "corporate" | "mixed";

const REGION_COLORS: Record<string, string> = {
  uttarakhand: "from-emerald-500 to-green-600",
  himachal: "from-sky-500 to-indigo-600",
};

const CATEGORY_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  bachelor: { bg: "bg-orange-100", text: "text-orange-700", label: "Bachelor" },
  corporate: { bg: "bg-blue-100", text: "text-blue-700", label: "Corporate" },
  mixed: { bg: "bg-purple-100", text: "text-purple-700", label: "Mixed" },
};

const REGION_LABELS: Record<string, string> = {
  uttarakhand: "Uttarakhand",
  himachal: "Himachal",
};

export default function TripsPage() {
  const trips = useQuery(api.bookings.listOpenTrips);
  const { isSignedIn } = useAuth();
  const [region, setRegion] = useState<Region>("all");
  const [category, setCategory] = useState<Category>("all");

  const filteredTrips = trips?.filter((trip: any) => {
    if (region !== "all" && trip.region !== region) return false;
    if (category !== "all" && trip.category !== category) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">All Trips</h1>
          <p className="text-gray-500 mt-1">Browse group trips across Uttarakhand &amp; Himachal Pradesh</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-gray-500 self-center mr-1">Region:</span>
            {(["all", "uttarakhand", "himachal"] as Region[]).map((r) => (
              <button
                key={r}
                onClick={() => setRegion(r)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  region === r
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {r === "all" ? "All" : r === "uttarakhand" ? "Uttarakhand" : "Himachal Pradesh"}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-gray-500 self-center mr-1">Category:</span>
            {(["all", "bachelor", "corporate", "mixed"] as Category[]).map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  category === c
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {c === "all" ? "All" : c === "bachelor" ? "🎓 Bachelor" : c === "corporate" ? "🏢 Corporate" : "🌟 Mixed"}
              </button>
            ))}
          </div>
        </div>

        {trips === undefined && (
          <div className="text-center py-20">
            <div className="inline-flex items-center gap-3 text-gray-400">
              <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
              Loading trips...
            </div>
          </div>
        )}

        {filteredTrips && filteredTrips.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">No trips match your filters.</p>
            <button
              onClick={() => { setRegion("all"); setCategory("all"); }}
              className="mt-3 text-orange-600 hover:text-orange-700 text-sm font-medium"
            >
              Clear all filters
            </button>
          </div>
        )}

        {filteredTrips && filteredTrips.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrips.map((trip: any) => (
              <TripCard key={trip._id} trip={trip} isSignedIn={isSignedIn} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TripCard({ trip, isSignedIn }: { trip: any; isSignedIn: boolean | undefined }) {
  const spotsLeft = trip.availableSeats;
  const isAlmostFull = spotsLeft <= 5 && spotsLeft > 0;
  const isSoldOut = spotsLeft === 0;
  const cat = CATEGORY_STYLES[trip.category] || CATEGORY_STYLES.mixed;
  const gradient = REGION_COLORS[trip.region] || "from-orange-500 to-amber-500";

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300 group">
      {trip.imageUrl ? (
        <div className="h-48 bg-gray-200 bg-cover bg-center group-hover:scale-[1.02] transition-transform" style={{ backgroundImage: `url(${trip.imageUrl})` }} />
      ) : (
        <div className={`h-48 bg-gradient-to-br ${gradient} flex items-center justify-center relative overflow-hidden`}>
          <span className="text-white text-6xl font-extrabold opacity-20 select-none">
            {trip.destination.charAt(0)}
          </span>
          <div className="absolute top-3 left-3 flex gap-1.5">
            <span className={`${cat.bg} ${cat.text} text-xs font-semibold px-2.5 py-1 rounded-full`}>
              {cat.label}
            </span>
            <span className="bg-white/90 text-gray-700 text-xs font-medium px-2.5 py-1 rounded-full">
              {REGION_LABELS[trip.region] || trip.region}
            </span>
          </div>
          {isSoldOut && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="text-white font-bold text-lg bg-red-600 px-4 py-1.5 rounded-full">Sold Out</span>
            </div>
          )}
        </div>
      )}

      <div className="p-5">
        <div className="flex items-start justify-between mb-1.5">
          <h3 className="text-lg font-bold text-gray-900 line-clamp-1">{trip.title}</h3>
          <div className="flex-shrink-0 ml-2">
            {isSoldOut ? (
              <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">Sold Out</span>
            ) : isAlmostFull ? (
              <span className="inline-flex items-center rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-700 animate-pulse">{spotsLeft} left</span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">{spotsLeft} spots</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm text-gray-500 mb-3">
          <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {trip.destination}</span>
          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDate(trip.startDate)}</span>
        </div>

        <p className="text-gray-600 text-sm line-clamp-2 mb-4">{trip.description}</p>

        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(trip.pricePerSeat)}</p>
            <p className="text-xs text-gray-400">Deposit: {formatCurrency(trip.depositAmount)}</p>
          </div>

          {isSoldOut ? (
            <Button variant="outline" size="sm" disabled>Join Waitlist</Button>
          ) : isSignedIn ? (
            <Link href={`/trips/${trip._id}`}>
              <Button size="sm" className="gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md">
                Book Now <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          ) : (
            <SignInButton mode="modal">
              <Button size="sm" className="gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md">
                Sign In <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </SignInButton>
          )}
        </div>
      </div>
    </div>
  );
}