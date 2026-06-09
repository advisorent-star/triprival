"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Navbar } from "@/components/Navbar";
import { SignInButton, useAuth } from "@/components/safeClerk";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Mountain,
  MapPin,
  Calendar,
  Users,
  ArrowRight,
  Flame,
  Trees,
  Building2,
  Sparkles,
  Clock,
  TrendingUp,
  Shield,
} from "lucide-react";

type Region = "all" | "uttarakhand" | "himachal";
type Category = "all" | "bachelor" | "corporate" | "mixed";

const regionOptions: { value: Region; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "All", icon: <Mountain className="w-3.5 h-3.5" /> },
  { value: "uttarakhand", label: "Uttarakhand", icon: <Trees className="w-3.5 h-3.5" /> },
  { value: "himachal", label: "Himachal Pradesh", icon: <Flame className="w-3.5 h-3.5" /> },
];

const categoryOptions: { value: Category; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "All", icon: <Sparkles className="w-3.5 h-3.5" /> },
  { value: "bachelor", label: "Bachelor Trips", icon: <Flame className="w-3.5 h-3.5" /> },
  { value: "corporate", label: "Corporate Offsites", icon: <Building2 className="w-3.5 h-3.5" /> },
  { value: "mixed", label: "Mixed Groups", icon: <Users className="w-3.5 h-3.5" /> },
];

const categoryColors: Record<string, string> = {
  bachelor: "bg-orange-100 text-orange-700",
  corporate: "bg-blue-100 text-blue-700",
  mixed: "bg-purple-100 text-purple-700",
};

const regionBadgeColors: Record<string, string> = {
  uttarakhand: "bg-emerald-100 text-emerald-700",
  himachal: "bg-sky-100 text-sky-700",
};

const regionGradients: Record<string, string> = {
  uttarakhand: "from-emerald-500 to-green-600",
  himachal: "from-blue-500 to-indigo-600",
};

export default function HomePage() {
  const trips = useQuery(api.bookings.listOpenTrips);
  const { isSignedIn } = useAuth();
  const [selectedRegion, setSelectedRegion] = useState<Region>("all");
  const [selectedCategory, setSelectedCategory] = useState<Category>("all");

  const filteredTrips = useMemo(() => {
    if (!trips) return undefined;
    return trips.filter((trip: any) => {
      const regionMatch = selectedRegion === "all" || trip.region === selectedRegion;
      const categoryMatch = selectedCategory === "all" || trip.category === selectedCategory;
      return regionMatch && categoryMatch;
    });
  }, [trips, selectedRegion, selectedCategory]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* ─── HERO SECTION ─── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500">
        {/* Mountain silhouette overlay */}
        <div className="absolute inset-0 opacity-10">
          <svg
            className="absolute bottom-0 w-full h-64 text-white"
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            fill="currentColor"
          >
            <path d="M0,224L48,213.3C96,203,192,181,288,186.7C384,192,480,224,576,229.3C672,235,768,213,864,186.7C960,160,1056,128,1152,138.7C1248,149,1344,203,1392,229.3L1440,256L1440,320L0,320Z" />
          </svg>
        </div>

        {/* Decorative glow orbs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-amber-300/20 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-orange-300/20 rounded-full blur-3xl" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 mb-6 text-white/90 text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              Group trips, simplified
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white mb-6 leading-tight tracking-tight">
              Mountains Are Calling
            </h1>

            <p className="text-lg sm:text-xl text-white/90 max-w-2xl mx-auto mb-10 leading-relaxed">
              Group trips to Uttarakhand &amp; Himachal — reserve your seat, track your booking, pay to confirm.{" "}
              <span className="font-semibold text-white">No more WhatsApp chaos.</span>
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="#trips">
                <Button
                  size="lg"
                  className="bg-white text-orange-600 hover:bg-white/90 font-bold text-base px-8 h-12 shadow-lg shadow-orange-700/30 rounded-xl"
                >
                  Browse Trips
                  <ArrowRight className="w-5 h-5 ml-1" />
                </Button>
              </a>
              <a href="#how-it-works">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-white/40 text-white hover:bg-white/10 hover:border-white/60 font-semibold text-base px-8 h-12 rounded-xl"
                >
                  How It Works
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="relative bg-black/10 backdrop-blur-sm border-t border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
              <StatItem icon={<Users className="w-5 h-5" />} value="500+" label="Travelers" />
              <StatItem icon={<MapPin className="w-5 h-5" />} value="12" label="Destinations" />
              <StatItem icon={<TrendingUp className="w-5 h-5" />} value="₹4,499" label="Starting" />
              <StatItem icon={<Clock className="w-5 h-5" />} value="Real-time" label="Tracking" />
            </div>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section id="how-it-works" className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-12">
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <StepCard
              step={1}
              title="Reserve Your Seat"
              description="Pick a trip and reserve your spot instantly. No payment needed upfront."
              icon={<MapPin className="w-6 h-6" />}
            />
            <StepCard
              step={2}
              title="Track Your Booking"
              description="See real-time status updates. Know exactly where you stand — no more chasing organizers."
              icon={<Clock className="w-6 h-6" />}
            />
            <StepCard
              step={3}
              title="Pay & Confirm"
              description="Pay your deposit to confirm. Get instant confirmation and trip details."
              icon={<Shield className="w-6 h-6" />}
            />
          </div>
        </div>
      </section>

      {/* ─── FILTER TABS + TRIP CARDS ─── */}
      <section id="trips" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Region filter */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          {regionOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSelectedRegion(opt.value)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                selectedRegion === opt.value
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800"
              }`}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {categoryOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSelectedCategory(opt.value)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                selectedCategory === opt.value
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800"
              }`}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>

        {/* Loading state */}
        {filteredTrips === undefined && (
          <div className="text-center py-20">
            <div className="inline-flex items-center gap-3 text-gray-400">
              <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
              Loading trips...
            </div>
          </div>
        )}

        {/* Empty state */}
        {filteredTrips && filteredTrips.length === 0 && (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mountain className="w-8 h-8 text-gray-300" />
            </div>
            <p className="text-gray-500 text-lg font-medium">No trips match your filters</p>
            <p className="text-gray-400 mt-1">Try adjusting the region or category filters</p>
            <button
              onClick={() => {
                setSelectedRegion("all");
                setSelectedCategory("all");
              }}
              className="mt-4 text-orange-500 hover:text-orange-600 font-medium text-sm transition-colors"
            >
              Clear all filters
            </button>
          </div>
        )}

        {/* Trip cards grid */}
        {filteredTrips && filteredTrips.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrips.map((trip: any) => (
              <TripCard key={trip._id} trip={trip} isSignedIn={isSignedIn} />
            ))}
          </div>
        )}
      </section>

      {/* ─── FOOTER CTA ─── */}
      <section className="bg-gradient-to-r from-orange-600 to-amber-500 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Ready for the Mountains?
          </h2>
          <p className="text-white/90 text-lg mb-8 max-w-xl mx-auto">
            Join 500+ travelers who&apos;ve ditched WhatsApp chaos for transparent group trip bookings.
          </p>
          {isSignedIn ? (
            <Link href="/trips">
              <Button
                size="lg"
                className="bg-white text-orange-600 hover:bg-white/90 font-bold text-base px-8 h-12 shadow-lg rounded-xl"
              >
                View All Trips <ArrowRight className="w-5 h-5 ml-1" />
              </Button>
            </Link>
          ) : (
            <SignInButton mode="modal">
              <Button
                size="lg"
                className="bg-white text-orange-600 hover:bg-white/90 font-bold text-base px-8 h-12 shadow-lg rounded-xl"
              >
                Get Started <ArrowRight className="w-5 h-5 ml-1" />
              </Button>
            </SignInButton>
          )}
        </div>
      </section>
    </div>
  );
}

/* ─── Sub-components ─── */

function StatItem({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex items-center justify-center gap-3 text-white">
      <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
        {icon}
      </div>
      <div className="text-left">
        <p className="text-lg font-bold leading-tight">{value}</p>
        <p className="text-xs text-white/70 font-medium">{label}</p>
      </div>
    </div>
  );
}

function StepCard({
  step,
  title,
  description,
  icon,
}: {
  step: number;
  title: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="relative bg-gray-50 rounded-2xl p-8 text-center group hover:bg-orange-50 transition-colors">
      <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-5 shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
        {icon}
      </div>
      <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xs font-bold">
        {step}
      </div>
      <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function TripCard({ trip, isSignedIn }: { trip: any; isSignedIn: boolean | undefined }) {
  const spotsLeft = trip.availableSeats;
  const isAlmostFull = spotsLeft <= 5 && spotsLeft > 0;
  const isSoldOut = spotsLeft === 0;
  const gradient = regionGradients[trip.region] || "from-orange-500 to-amber-500";

  return (
    <div
      className={`bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:border-orange-200 transition-all group ${
        isSoldOut ? "opacity-75" : ""
      }`}
    >
      {/* Card image / gradient header */}
      {trip.imageUrl ? (
        <div
          className="h-48 bg-gray-200 bg-cover bg-center group-hover:scale-[1.02] transition-transform"
          style={{ backgroundImage: `url(${trip.imageUrl})` }}
        />
      ) : (
        <div
          className={`h-48 bg-gradient-to-br ${gradient} flex items-center justify-center relative overflow-hidden`}
        >
          {/* Decorative circles */}
          <div className="absolute top-4 right-4 w-20 h-20 bg-white/10 rounded-full" />
          <div className="absolute bottom-2 left-6 w-14 h-14 bg-white/10 rounded-full" />
          <span className="text-white text-6xl font-extrabold opacity-30 select-none">
            {trip.destination.charAt(0)}
          </span>
        </div>
      )}

      {/* Badges row */}
      <div className="px-5 pt-4 flex flex-wrap gap-2">
        {trip.category && (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              categoryColors[trip.category] || "bg-gray-100 text-gray-700"
            }`}
          >
            {trip.category === "bachelor"
              ? "Bachelor"
              : trip.category === "corporate"
                ? "Corporate"
                : "Mixed"}
          </span>
        )}
        {trip.region && (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              regionBadgeColors[trip.region] || "bg-gray-100 text-gray-700"
            }`}
          >
            {trip.region === "uttarakhand" ? "Uttarakhand" : "Himachal"}
          </span>
        )}
        {isSoldOut ? (
          <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
            Sold Out
          </span>
        ) : isAlmostFull ? (
          <span className="inline-flex items-center rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-700 animate-pulse">
            {spotsLeft} spots left
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
            {spotsLeft} spots left
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="px-5 pt-3 pb-5">
        <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-orange-600 transition-colors">
          {trip.title}
        </h3>

        <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-1">
          <MapPin className="w-4 h-4 text-orange-400" />
          {trip.destination}
        </div>

        <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-4">
          <Calendar className="w-4 h-4 text-orange-400" />
          {formatDate(trip.startDate)} — {formatDate(trip.endDate)}
        </div>

        <p className="text-gray-600 text-sm line-clamp-2 mb-4">{trip.description}</p>

        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(trip.pricePerSeat)}</p>
            <p className="text-xs text-gray-400">Deposit: {formatCurrency(trip.depositAmount)}</p>
          </div>

          {isSoldOut ? (
            <Button variant="outline" disabled className="rounded-lg">
              Join Waitlist
            </Button>
          ) : isSignedIn ? (
            <Link href={`/trips/${trip._id}`}>
              <Button className="gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-md shadow-orange-500/20 rounded-lg">
                Book Now <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          ) : (
            <SignInButton mode="modal">
              <Button className="gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-md shadow-orange-500/20 rounded-lg">
                Sign In to Book <ArrowRight className="w-4 h-4" />
              </Button>
            </SignInButton>
          )}
        </div>
      </div>
    </div>
  );
}