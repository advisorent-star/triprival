"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { useSyncUser } from "@/components/useSyncUser";
import { useUser, SignInButton } from "@/components/safeClerk";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Route,
  Loader2,
  User,
} from "lucide-react";

type Region = "uttarakhand" | "himachal";
type Category = "bachelor" | "corporate" | "mixed";

interface ItineraryDay {
  day: number;
  title: string;
  description: string;
}

const regionLabels: Record<string, string> = {
  uttarakhand: "Uttarakhand",
  himachal: "Himachal Pradesh",
};

const categoryLabels: Record<string, string> = {
  bachelor: "Bachelor Trip",
  corporate: "Corporate Offsite",
  mixed: "Mixed Group",
};

const categoryIcons: Record<string, React.ReactNode> = {
  bachelor: <span className="text-sm">🎓</span>,
  corporate: <span className="text-sm">🏢</span>,
  mixed: <span className="text-sm">🌟</span>,
};

export default function CreateTripPage() {
  const { isSignedIn, user } = useUser();
  const dbUser = useSyncUser();
  const router = useRouter();
  const createTrip = useMutation(api.trips.createTrip);
  const surveyCompleted = useQuery(
    api.travelProfiles.hasCompletedSurvey,
    isSignedIn && user ? { clerkId: user.id } : "skip"
  );

  const [form, setForm] = useState({
    title: "",
    destination: "",
    region: "" as Region | "",
    category: "" as Category | "",
    description: "",
    startDate: "",
    endDate: "",
    totalSeats: 20,
    pricePerSeat: "",
    depositAmount: "",
    imageUrl: "",
    inclusionsText: "",
    exclusionsText: "",
  });

  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addItineraryDay = () => {
    setItinerary((prev) => [
      ...prev,
      { day: prev.length + 1, title: "", description: "" },
    ]);
  };

  const removeItineraryDay = (index: number) => {
    setItinerary((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      return updated.map((day, i) => ({ ...day, day: i + 1 }));
    });
  };

  const updateItinerary = (
    index: number,
    field: keyof ItineraryDay,
    value: string
  ) => {
    setItinerary((prev) =>
      prev.map((day, i) => (i === index ? { ...day, [field]: value } : day))
    );
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.title.trim()) newErrors.title = "Title is required";
    if (!form.destination.trim()) newErrors.destination = "Destination is required";
    if (!form.region) newErrors.region = "Region is required";
    if (!form.category) newErrors.category = "Category is required";
    if (!form.description.trim()) newErrors.description = "Description is required";
    if (!form.startDate) newErrors.startDate = "Start date is required";
    if (!form.endDate) newErrors.endDate = "End date is required";

    if (form.startDate && form.endDate) {
      const start = new Date(form.startDate).getTime();
      const end = new Date(form.endDate).getTime();
      if (end <= start) {
        newErrors.endDate = "End date must be after start date";
      }
    }

    if (!form.pricePerSeat || parseInt(form.pricePerSeat) <= 0) {
      newErrors.pricePerSeat = "Valid price is required";
    }
    if (
      !form.depositAmount ||
      parseInt(form.depositAmount) <= 0
    ) {
      newErrors.depositAmount = "Valid deposit amount is required";
    }
    if (
      form.depositAmount &&
      form.pricePerSeat &&
      parseInt(form.depositAmount) > parseInt(form.pricePerSeat)
    ) {
      newErrors.depositAmount = "Deposit cannot exceed total price";
    }

    if (form.totalSeats < 1) newErrors.totalSeats = "At least 1 seat required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !dbUser) return;

    setIsSubmitting(true);
    try {
      const tripId = await createTrip({
        title: form.title.trim(),
        destination: form.destination.trim(),
        region: form.region as Region,
        category: form.category as Category,
        description: form.description.trim(),
        startDate: new Date(form.startDate).getTime(),
        endDate: new Date(form.endDate).getTime(),
        totalSeats: form.totalSeats,
        pricePerSeat: parseInt(form.pricePerSeat) * 100,
        depositAmount: parseInt(form.depositAmount) * 100,
        imageUrl: form.imageUrl.trim() || undefined,
        inclusions: form.inclusionsText
          ? form.inclusionsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
        exclusions: form.exclusionsText
          ? form.exclusionsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
        itinerary: itinerary.length > 0 ? itinerary : undefined,
      });

      router.push(`/trips/${tripId}`);
    } catch (error: any) {
      alert(error.message || "Failed to create trip. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateField = (field: string, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const inputClass = (field: string) =>
    `mt-1 ${errors[field] ? "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/30" : ""}`;

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Plus className="w-10 h-10 text-orange-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Create a New Trip
          </h1>
          <p className="text-gray-500 text-lg mb-8 max-w-md mx-auto">
            Sign in to create and publish new trips for travelers to discover
            and book.
          </p>
          <SignInButton mode="modal">
            <Button
              size="lg"
              className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-lg shadow-orange-500/20 rounded-xl px-8"
            >
              Sign In to Create
            </Button>
          </SignInButton>
        </div>
      </div>
    );
  }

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

        <div className="mb-4">
          <h1 className="text-3xl font-bold text-gray-900">Create Trip</h1>
          <p className="text-gray-500 mt-1">
            Fill in the details below to publish a new trip
          </p>
        </div>

        {surveyCompleted === false && (
          <div className="mb-6 bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900">Complete your traveler profile</p>
                <p className="text-xs text-gray-600 mt-0.5">
                  Fill in your travel preferences to find compatible trip buddies. It takes 2 minutes.
                </p>
              </div>
              <Link
                href="/profile"
                className="shrink-0 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-sm font-medium rounded-xl transition-all shadow-sm"
              >
                Complete Profile
              </Link>
            </div>
          </div>
        )}

        <div className="space-y-8">
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">
              Basic Information
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              What&apos;s the trip called and where is it going?
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="title">Trip Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g. Rishikesh Riverside Weekend"
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  className={inputClass("title")}
                />
                {errors.title && (
                  <p className="text-red-600 text-sm mt-1">{errors.title}</p>
                )}
              </div>

              <div>
                <Label htmlFor="destination">Destination *</Label>
                <Input
                  id="destination"
                  placeholder="e.g. Rishikesh"
                  value={form.destination}
                  onChange={(e) => updateField("destination", e.target.value)}
                  className={inputClass("destination")}
                />
                {errors.destination && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors.destination}
                  </p>
                )}
              </div>

              <div>
                <Label>Region *</Label>
                <div className="flex gap-2 mt-1">
                  {(["uttarakhand", "himachal"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => updateField("region", form.region === r ? "" : r)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        form.region === r
                          ? "bg-orange-500 text-white shadow-md"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {regionLabels[r]}
                    </button>
                  ))}
                </div>
                {errors.region && (
                  <p className="text-red-600 text-sm mt-1">{errors.region}</p>
                )}
              </div>

              <div>
                <Label>Category *</Label>
                <div className="flex gap-2 mt-1 flex-wrap">
                  {(["bachelor", "corporate", "mixed"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateField("category", form.category === c ? "" : c)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                        form.category === c
                          ? "bg-orange-500 text-white shadow-md"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {categoryIcons[c]}
                      {categoryLabels[c]}
                    </button>
                  ))}
                </div>
                {errors.category && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors.category}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the trip — what makes it special, what to expect, itinerary highlights..."
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  className={`mt-1 min-h-[100px] ${inputClass("description")}`}
                />
                {errors.description && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">
              Dates &amp; Capacity
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              When is the trip and how many spots are available?
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => updateField("startDate", e.target.value)}
                  className={inputClass("startDate")}
                />
                {errors.startDate && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors.startDate}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="endDate">End Date *</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => updateField("endDate", e.target.value)}
                  className={inputClass("endDate")}
                />
                {errors.endDate && (
                  <p className="text-red-600 text-sm mt-1">{errors.endDate}</p>
                )}
              </div>

              <div>
                <Label>Total Seats *</Label>
                <div className="flex items-center gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        "totalSeats",
                        Math.max(1, form.totalSeats - 1)
                      )
                    }
                    className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
                  >
                    −
                  </button>
                  <span className="text-xl font-semibold w-8 text-center">
                    {form.totalSeats}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("totalSeats", form.totalSeats + 1)
                    }
                    className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
                  >
                    +
                  </button>
                  <span className="text-sm text-gray-500">seats</span>
                </div>
                {errors.totalSeats && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors.totalSeats}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">
              Pricing
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Set the price per seat and deposit amount (in ₹)
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pricePerSeat">Price per Seat (₹) *</Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                    ₹
                  </span>
                  <Input
                    id="pricePerSeat"
                    type="number"
                    min="0"
                    placeholder="5000"
                    value={form.pricePerSeat}
                    onChange={(e) =>
                      updateField("pricePerSeat", e.target.value)
                    }
                    className={`pl-7 ${inputClass("pricePerSeat")}`}
                  />
                </div>
                {errors.pricePerSeat && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors.pricePerSeat}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="depositAmount">Deposit Amount (₹) *</Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                    ₹
                  </span>
                  <Input
                    id="depositAmount"
                    type="number"
                    min="0"
                    placeholder="2000"
                    value={form.depositAmount}
                    onChange={(e) =>
                      updateField("depositAmount", e.target.value)
                    }
                    className={`pl-7 ${inputClass("depositAmount")}`}
                  />
                </div>
                {errors.depositAmount && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors.depositAmount}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">
              Media
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Add an optional cover image for the trip
            </p>

            <div>
              <Label htmlFor="imageUrl">Cover Image URL (optional)</Label>
              <Input
                id="imageUrl"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={form.imageUrl}
                onChange={(e) => updateField("imageUrl", e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">
              Inclusions &amp; Exclusions
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              What&apos;s included and what&apos;s not (comma-separated list)
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="inclusionsText">Inclusions (optional)</Label>
                <Textarea
                  id="inclusionsText"
                  placeholder="Accommodation, Meals, Transportation, Guide"
                  value={form.inclusionsText}
                  onChange={(e) =>
                    updateField("inclusionsText", e.target.value)
                  }
                  className="mt-1 min-h-[80px]"
                />
              </div>

              <div>
                <Label htmlFor="exclusionsText">Exclusions (optional)</Label>
                <Textarea
                  id="exclusionsText"
                  placeholder="Personal expenses, Insurance, Tips"
                  value={form.exclusionsText}
                  onChange={(e) =>
                    updateField("exclusionsText", e.target.value)
                  }
                  className="mt-1 min-h-[80px]"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-semibold text-gray-900">
                Itinerary
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addItineraryDay}
                className="gap-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Day
              </Button>
            </div>
            <p className="text-sm text-gray-500 mb-6">
              Break down the trip day by day (optional)
            </p>

            {itinerary.length === 0 && (
              <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                <Route className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">
                  No itinerary days added yet
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addItineraryDay}
                  className="mt-3 gap-1.5 rounded-xl"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Day
                </Button>
              </div>
            )}

            {itinerary.length > 0 && (
              <div className="space-y-4">
                {itinerary.map((day, index) => (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-xl p-4 relative"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center justify-center w-7 h-7 bg-orange-100 rounded-full text-orange-700 text-sm font-semibold">
                        {day.day}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItineraryDay(index)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <Label htmlFor={`itinerary-title-${index}`}>
                          Day Title
                        </Label>
                        <Input
                          id={`itinerary-title-${index}`}
                          placeholder="e.g. Arrival &amp; River Rafting"
                          value={day.title}
                          onChange={(e) =>
                            updateItinerary(index, "title", e.target.value)
                          }
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`itinerary-desc-${index}`}>
                          Description
                        </Label>
                        <Textarea
                          id={`itinerary-desc-${index}`}
                          placeholder="What happens on this day?"
                          value={day.description}
                          onChange={(e) =>
                            updateItinerary(
                              index,
                              "description",
                              e.target.value
                            )
                          }
                          className="mt-1 min-h-[60px]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 pb-8">
            <Button
              variant="outline"
              onClick={() => router.push("/trips")}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl px-8"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Trip...
                </span>
              ) : (
                "Create Trip"
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
