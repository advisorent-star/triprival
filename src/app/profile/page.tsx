"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useSyncUser } from "@/components/useSyncUser";
import { Navbar } from "@/components/Navbar";
import { ProfilePhotoUpload } from "@/components/ProfilePhotoUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUser, SignInButton } from "@/components/safeClerk";
import {
  User,
  MapPin,
  Globe,
  Bird,
  Tent,
  Wallet,
  Binary,
  Home,
  Users,
  Hash,
  Camera,
  Check,
  Save,
  Loader2,
} from "lucide-react";

type TravelStyle = "spontaneous" | "planned" | "party" | "chill" | "adventure" | "relaxed";
type TripType = "trekking" | "city_exploration" | "road_trips" | "beach" | "wildlife" | "cultural" | "food";
type BudgetRange = "backpacker" | "mid_range" | "luxury";
type PacePref = "packed" | "moderate" | "slow";
type AccoStyle = "hostels" | "budget_hotels" | "premium" | "mixed";
type GenderPref = "male" | "female" | "any";
type AgeBracket = "18_25" | "26_35" | "36_45" | "46_plus";
type Gender = "male" | "female" | "other" | "prefer_not_to_say";

const travelStyleOptions: { value: TravelStyle; label: string }[] = [
  { value: "spontaneous", label: "Spontaneous" },
  { value: "planned", label: "Planned" },
  { value: "party", label: "Party" },
  { value: "chill", label: "Chill" },
  { value: "adventure", label: "Adventure" },
  { value: "relaxed", label: "Relaxed" },
];

const tripTypeOptions: { value: TripType; label: string }[] = [
  { value: "trekking", label: "Trekking" },
  { value: "city_exploration", label: "City Exploration" },
  { value: "road_trips", label: "Road Trips" },
  { value: "beach", label: "Beach" },
  { value: "wildlife", label: "Wildlife" },
  { value: "cultural", label: "Cultural" },
  { value: "food", label: "Food" },
];

const budgetRangeOptions: { value: BudgetRange; label: string }[] = [
  { value: "backpacker", label: "Backpacker" },
  { value: "mid_range", label: "Mid Range" },
  { value: "luxury", label: "Luxury" },
];

const paceOptions: { value: PacePref; label: string }[] = [
  { value: "packed", label: "Packed Itinerary" },
  { value: "moderate", label: "Moderate" },
  { value: "slow", label: "Slow Travel" },
];

const accoOptions: { value: AccoStyle; label: string }[] = [
  { value: "hostels", label: "Hostels" },
  { value: "budget_hotels", label: "Budget Hotels" },
  { value: "premium", label: "Premium" },
  { value: "mixed", label: "Mixed" },
];

const genderPrefOptions: { value: GenderPref; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "any", label: "Any" },
];

const ageBracketOptions: { value: AgeBracket; label: string }[] = [
  { value: "18_25", label: "18–25" },
  { value: "26_35", label: "26–35" },
  { value: "36_45", label: "36–45" },
  { value: "46_plus", label: "46+" },
];

const genderOptions: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export default function ProfilePage() {
  const { isSignedIn, user } = useUser();
  const dbUser = useSyncUser();
  const profileData = useQuery(api.travelProfiles.getMyProfile, dbUser && user ? { clerkId: user.id } : "skip");
  const saveProfile = useMutation(api.travelProfiles.createOrUpdateProfile);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Form state
  const [bio, setBio] = useState("");
  const [age, setAge] = useState<number | undefined>();
  const [gender, setGender] = useState<Gender | undefined>();
  const [homeCity, setHomeCity] = useState("");
  const [languages, setLanguages] = useState("");
  const [travelStyle, setTravelStyle] = useState<TravelStyle[]>([]);
  const [tripTypes, setTripTypes] = useState<TripType[]>([]);
  const [budgetRange, setBudgetRange] = useState<BudgetRange | undefined>();
  const [pacePreference, setPacePreference] = useState<PacePref | undefined>();
  const [accommodationStyle, setAccommodationStyle] = useState<AccoStyle | undefined>();
  const [genderPreference, setGenderPreference] = useState<GenderPref | undefined>();
  const [ageBracket, setAgeBracket] = useState<AgeBracket | undefined>();
  const [instagram, setInstagram] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [profilePhotoId, setProfilePhotoId] = useState<string | undefined>();

  // Load existing profile data
  useEffect(() => {
    if (!profileData?.profile) return;
    const p = profileData.profile;
    setBio(p.bio ?? "");
    setAge(p.age ?? undefined);
    setGender(p.gender ?? undefined);
    setHomeCity(p.homeCity ?? "");
    setLanguages((p.languages ?? []).join(", "));
    setTravelStyle((p.travelStyle ?? []) as TravelStyle[]);
    setTripTypes((p.tripTypes ?? []) as TripType[]);
    setBudgetRange(p.budgetRange ?? undefined);
    setPacePreference(p.pacePreference ?? undefined);
    setAccommodationStyle(p.accommodationStyle ?? undefined);
    setGenderPreference(p.genderPreference ?? undefined);
    setAgeBracket(p.ageBracket ?? undefined);
    setIsVisible(p.isVisibleForMatching);
    setProfilePhotoId(p.profilePhotoId ?? undefined);
    const ig = (p.socialLinks ?? []).find((s: any) => s.platform === "instagram");
    const li = (p.socialLinks ?? []).find((s: any) => s.platform === "linkedin");
    if (ig) setInstagram(ig.url);
    if (li) setLinkedin(li.url);
  }, [profileData]);

  const toggleMulti = <T,>(arr: T[], val: T): T[] => {
    return arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];
  };

  const handleSave = async () => {
    if (!dbUser) return;
    setSaving(true);
    setSaved(false);

    const langs = languages
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean);

    const socialLinks: { platform: "instagram" | "linkedin"; url: string }[] = [];
    if (instagram.trim()) socialLinks.push({ platform: "instagram", url: instagram.trim() });
    if (linkedin.trim()) socialLinks.push({ platform: "linkedin", url: linkedin.trim() });

    try {
      await saveProfile({
        bio: bio || undefined,
        age: age || undefined,
        gender: gender || undefined,
        homeCity: homeCity || undefined,
        languages: langs.length ? langs : undefined,
        travelStyle: travelStyle.length ? travelStyle : undefined,
        tripTypes: tripTypes.length ? tripTypes : undefined,
        budgetRange: budgetRange || undefined,
        pacePreference: pacePreference || undefined,
        accommodationStyle: accommodationStyle || undefined,
        genderPreference: genderPreference || undefined,
        ageBracket: ageBracket || undefined,
        socialLinks: socialLinks.length ? socialLinks : undefined,
        profilePhotoId: profilePhotoId as any || undefined,
        surveyCompleted: true,
        isVisibleForMatching: isVisible,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      alert(e.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <User className="w-10 h-10 text-orange-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Your Traveler Profile</h1>
          <p className="text-gray-500 text-lg mb-8 max-w-md mx-auto">
            Sign in to create your profile and find travel buddies.
          </p>
          <SignInButton mode="modal">
            <Button size="lg" className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-lg rounded-xl px-8">
              Sign In
            </Button>
          </SignInButton>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="inline-flex items-center gap-3 text-gray-400">
            <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
            Loading profile...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Traveler Profile</h1>
            <p className="text-gray-500 mt-1">Help others find the perfect travel buddy</p>
          </div>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/20 rounded-xl"
          >
            {saving ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
            ) : saved ? (
              <><Check className="w-4 h-4" /> Saved!</>
            ) : (
              <><Save className="w-4 h-4" /> Save Profile</>
            )}
          </Button>
        </div>

        {/* Photo */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Camera className="w-5 h-5 text-orange-500" />
            Profile Photo
          </h2>
          <ProfilePhotoUpload
            currentPhotoId={profilePhotoId}
            onPhotoChange={setProfilePhotoId}
          />
        </section>

        {/* Basic Info */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-orange-500" />
            About You
          </h2>
          <div className="space-y-4">
            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                placeholder="Tell people about yourself — your vibe, what you're looking for in a travel buddy..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 resize-none"
                rows={3}
                maxLength={500}
              />
              <p className="text-xs text-gray-400 mt-1 text-right">{bio.length}/500</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  min={18}
                  max={120}
                  placeholder="25"
                  value={age ?? ""}
                  onChange={(e) => setAge(e.target.value ? parseInt(e.target.value) : undefined)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Gender</Label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {genderOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setGender(gender === opt.value ? undefined : opt.value)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        gender === opt.value
                          ? "bg-orange-500 text-white shadow-sm"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="homeCity">Home City</Label>
                <Input
                  id="homeCity"
                  placeholder="e.g. Delhi"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="languages">Languages (comma-separated)</Label>
                <Input
                  id="languages"
                  placeholder="Hindi, English, Punjabi..."
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Travel Survey */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-orange-500" />
            Travel Personality
          </h2>
          <p className="text-sm text-gray-500 mb-6">These help us find compatible travel buddies for you</p>

          <div className="space-y-6">
            {/* Travel Style */}
            <div>
              <Label className="flex items-center gap-1.5 text-gray-700">
                <Bird className="w-4 h-4 text-orange-400" />
                Travel Style
              </Label>
              <p className="text-xs text-gray-400 mb-2">How do you like to travel? (pick all that apply)</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {travelStyleOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setTravelStyle(toggleMulti(travelStyle, opt.value))}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      travelStyle.includes(opt.value)
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Trip Types */}
            <div>
              <Label className="flex items-center gap-1.5 text-gray-700">
                <Tent className="w-4 h-4 text-orange-400" />
                Trip Types
              </Label>
              <p className="text-xs text-gray-400 mb-2">What kind of trips do you enjoy? (pick all that apply)</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {tripTypeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setTripTypes(toggleMulti(tripTypes, opt.value))}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      tripTypes.includes(opt.value)
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Budget Range */}
            <div>
              <Label className="flex items-center gap-1.5 text-gray-700">
                <Wallet className="w-4 h-4 text-orange-400" />
                Budget Range
              </Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {budgetRangeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setBudgetRange(budgetRange === opt.value ? undefined : opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      budgetRange === opt.value
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pace Preference */}
            <div>
              <Label className="flex items-center gap-1.5 text-gray-700">
                <Binary className="w-4 h-4 text-orange-400" />
                Pace Preference
              </Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {paceOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setPacePreference(pacePreference === opt.value ? undefined : opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      pacePreference === opt.value
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Accommodation Style */}
            <div>
              <Label className="flex items-center gap-1.5 text-gray-700">
                <Home className="w-4 h-4 text-orange-400" />
                Accommodation Style
              </Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {accoOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setAccommodationStyle(accommodationStyle === opt.value ? undefined : opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      accommodationStyle === opt.value
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Companion Preferences */}
            <div className="pt-4 border-t border-gray-100">
              <p className="text-sm font-semibold text-gray-700 mb-3">Companion Preferences</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="flex items-center gap-1.5 text-gray-700">
                    <Users className="w-4 h-4 text-orange-400" />
                    Gender Preference
                  </Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {genderPrefOptions.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setGenderPreference(genderPreference === opt.value ? undefined : opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          genderPreference === opt.value
                            ? "bg-orange-500 text-white shadow-sm"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="flex items-center gap-1.5 text-gray-700">
                    <Hash className="w-4 h-4 text-orange-400" />
                    Age Bracket
                  </Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {ageBracketOptions.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setAgeBracket(ageBracket === opt.value ? undefined : opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          ageBracket === opt.value
                            ? "bg-orange-500 text-white shadow-sm"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Social Proof */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2">
            <Globe className="w-5 h-5 text-orange-500" />
            Social Proof
          </h2>
          <p className="text-sm text-gray-500 mb-4">Link your social profiles to build trust with potential travel buddies</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="instagram">Instagram URL (optional)</Label>
              <Input
                id="instagram"
                placeholder="https://instagram.com/yourhandle"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="linkedin">LinkedIn URL (optional)</Label>
              <Input
                id="linkedin"
                placeholder="https://linkedin.com/in/yourhandle"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
        </section>

        {/* Visibility Toggle */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Discoverability</h2>
              <p className="text-sm text-gray-500 mt-1">
                When enabled, your profile will appear in search results so other travelers can find you.
              </p>
            </div>
            <button
              onClick={() => setIsVisible(!isVisible)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                isVisible ? "bg-orange-500" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  isVisible ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </section>

        {/* Bottom Save */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={saving}
            size="lg"
            className="gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/20 rounded-xl px-8"
          >
            {saving ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
            ) : saved ? (
              <><Check className="w-4 h-4" /> Saved!</>
            ) : (
              <><Save className="w-4 h-4" /> Save Profile</>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
