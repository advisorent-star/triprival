"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { useSyncUser } from "@/components/useSyncUser";
import { Navbar } from "@/components/Navbar";
import { useUser, SignInButton } from "@/components/safeClerk";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import {
  Users,
  Compass,
  MessageCircle,
  Check,
  X,
  Send,
  Loader2,
  MapPin,
  Wallet,
  Hash,
  Sparkles,
  User,
  Clock,
  Star,
  Ban,
  UserCheck,
} from "lucide-react";

type Tab = "discover" | "requests" | "matches";
type RegionFilter = "all" | "uttarakhand" | "himachal";

const regionLabels: Record<string, string> = {
  uttarakhand: "Uttarakhand",
  himachal: "Himachal Pradesh",
};

const travelStyleLabels: Record<string, string> = {
  spontaneous: "Spontaneous", planned: "Planned", party: "Party",
  chill: "Chill", adventure: "Adventure", relaxed: "Relaxed",
};

const budgetLabels: Record<string, string> = {
  backpacker: "Backpacker", mid_range: "Mid Range", luxury: "Luxury",
};

const styleColors: Record<string, string> = {
  spontaneous: "bg-purple-100 text-purple-700",
  planned: "bg-blue-100 text-blue-700",
  party: "bg-pink-100 text-pink-700",
  chill: "bg-teal-100 text-teal-700",
  adventure: "bg-orange-100 text-orange-700",
  relaxed: "bg-green-100 text-green-700",
};

export default function TripmatePage() {
  const { isSignedIn } = useUser();
  useSyncUser();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("discover");
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("all");
  const [showRequestModal, setShowRequestModal] = useState<{
    userId: string;
    name: string;
  } | null>(null);
  const [requestMessage, setRequestMessage] = useState("");
  const [sendingRequest, setSendingRequest] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);

  // Queries
  const travelers = useQuery(
    api.matching.discoverTravelers,
    {
      region: regionFilter !== "all" ? regionFilter : undefined,
    }
  );
  const matchRequests = useQuery(api.matching.getMyMatchRequests);
  const myMatches = useQuery(api.matching.getMyMatches);

  // Mutations
  const sendMatch = useMutation(api.matching.sendMatchRequest);
  const respondToMatch = useMutation(api.matching.respondToMatchRequest);
  const cancelMatch = useMutation(api.matching.cancelMatchRequest);
  const getOrCreateChat = useMutation(api.chats.getOrCreateChat);

  const handleSendRequest = async () => {
    if (!showRequestModal) return;
    setSendingRequest(true);
    try {
      await sendMatch({
        receiverId: showRequestModal.userId as any,
        message: requestMessage.trim() || undefined,
      });
      setShowRequestModal(null);
      setRequestMessage("");
    } catch (e: any) {
      alert(e.message || "Failed to send request.");
    } finally {
      setSendingRequest(false);
    }
  };

  const handleRespond = async (requestId: string, accept: boolean) => {
    try {
      await respondToMatch({ requestId: requestId as any, accept });
    } catch (e: any) {
      alert(e.message || "Failed to respond.");
    }
  };

  const handleCancel = async (requestId: string) => {
    try {
      await cancelMatch({ requestId: requestId as any });
    } catch (e: any) {
      alert(e.message || "Failed to cancel.");
    }
  };

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="w-10 h-10 text-orange-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Find Your Travel Buddy</h1>
          <p className="text-gray-500 text-lg mb-8 max-w-md mx-auto">
            Discover like-minded travelers, send match requests, and plan adventures together.
          </p>
          <SignInButton mode="modal">
            <Button size="lg" className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-lg rounded-xl px-8">
              Sign In to Get Started
            </Button>
          </SignInButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Find a Tripmate</h1>
          <p className="text-gray-500 mt-1">Discover travelers, send requests, and build your travel crew</p>
        </div>

        {/* Tab bar */}
        <div className="flex gap-2 mb-8 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("discover")}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "discover"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Compass className="w-4 h-4 inline mr-1.5" />
            Discover
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "requests"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <MessageCircle className="w-4 h-4 inline mr-1.5" />
            Requests
            {matchRequests && matchRequests.incoming.length > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold bg-orange-500 text-white rounded-full">
                {matchRequests.incoming.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("matches")}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "matches"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <UserCheck className="w-4 h-4 inline mr-1.5" />
            Matches
            {myMatches && myMatches.length > 0 && (
              <span className="ml-1.5 text-xs text-gray-400">({myMatches.length})</span>
            )}
          </button>
        </div>

        {/* ─── DISCOVER TAB ─── */}
        {activeTab === "discover" && (
          <div>
            {/* Region filter */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Region:</span>
              {(["all", "uttarakhand", "himachal"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRegionFilter(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    regionFilter === r
                      ? "bg-orange-500 text-white shadow-sm"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {r === "all" ? "All Regions" : regionLabels[r]}
                </button>
              ))}
            </div>

            {/* Loading */}
            {travelers === undefined && (
              <div className="text-center py-20">
                <div className="inline-flex items-center gap-3 text-gray-400">
                  <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                  Finding travelers...
                </div>
              </div>
            )}

            {/* Empty */}
            {travelers && travelers.length === 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Compass className="w-8 h-8 text-orange-300" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No travelers found</h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Try expanding your filters or come back later. Make sure your own profile is complete and visible.
                </p>
                <Link href="/profile">
                  <Button variant="outline" className="mt-4 rounded-xl">
                    Edit My Profile
                  </Button>
                </Link>
              </div>
            )}

            {/* Traveler cards */}
            {travelers && travelers.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {travelers.map((t: any) => (
                  <div
                    key={t.userId}
                    className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:border-orange-200 transition-all flex flex-col"
                  >
                    {/* Score badge */}
                    <div className="relative">
                      <div className="h-32 bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
                        {t.profile?.profilePhotoId ? (
                          <div className="w-16 h-16 rounded-full bg-white/30" />
                        ) : (
                          <User className="w-12 h-12 text-white/60" />
                        )}
                      </div>
                      <div className="absolute -bottom-6 left-5">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-bold text-sm shadow-md border-2 border-white">
                          {t.compatibilityScore}
                        </div>
                      </div>
                      {t.compatibilityScore >= 8 && (
                        <div className="absolute top-3 right-3 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
                          <Star className="w-3 h-3" /> Best Match
                        </div>
                      )}
                    </div>

                    <div className="px-5 pt-8 pb-5 flex-1 flex flex-col">
                      {/* Name and basic info */}
                      <h3 className="text-lg font-bold text-gray-900">{t.name}</h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 mt-1 mb-3">
                        {t.profile?.age && <span>{t.profile.age} yrs</span>}
                        {t.profile?.homeCity && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-orange-400" />
                            {t.profile.homeCity}
                          </span>
                        )}
                      </div>

                      {/* Bio */}
                      {t.profile?.bio && (
                        <p className="text-sm text-gray-600 line-clamp-2 mb-3">{t.profile.bio}</p>
                      )}

                      {/* Travel style badges */}
                      {t.profile?.travelStyle && t.profile.travelStyle.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {t.profile.travelStyle.map((s: string) => (
                            <span
                              key={s}
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                styleColors[s] || "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {travelStyleLabels[s] || s}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Preference chips */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {t.profile?.budgetRange && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600">
                            <Wallet className="w-3 h-3" />
                            {budgetLabels[t.profile.budgetRange]}
                          </span>
                        )}
                        {t.profile?.ageBracket && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600">
                            <Hash className="w-3 h-3" />
                            {t.profile.ageBracket.replace("_", "–")}
                          </span>
                        )}
                        {t.profile?.genderPreference && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600">
                            <Users className="w-3 h-3" />
                            {t.profile.genderPreference === "any" ? "Open" : t.profile.genderPreference}
                          </span>
                        )}
                      </div>

                      {/* Compatibility score bar */}
                      <div className="mb-4">
                        <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                          <span className="flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-orange-400" />
                            Compatibility
                          </span>
                          <span className="font-semibold text-gray-600">{t.compatibilityScore}/11</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              t.compatibilityScore >= 7
                                ? "bg-green-500"
                                : t.compatibilityScore >= 4
                                  ? "bg-orange-400"
                                  : "bg-gray-300"
                            }`}
                            style={{ width: `${(t.compatibilityScore / 11) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Send request button */}
                      <div className="mt-auto">
                        <Button
                          onClick={() => setShowRequestModal({ userId: t.userId, name: t.name })}
                          className="w-full gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
                        >
                          <Send className="w-4 h-4" />
                          Send Match Request
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── REQUESTS TAB ─── */}
        {activeTab === "requests" && (
          <div>
            {matchRequests === undefined && (
              <div className="text-center py-20">
                <div className="inline-flex items-center gap-3 text-gray-400">
                  <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                  Loading requests...
                </div>
              </div>
            )}

            {matchRequests && (
              <div className="space-y-8">
                {/* Incoming */}
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-orange-500" />
                    Incoming Requests
                    {matchRequests.incoming.length > 0 && (
                      <span className="text-xs font-normal text-gray-400">({matchRequests.incoming.length})</span>
                    )}
                  </h2>

                  {matchRequests.incoming.length === 0 && (
                    <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
                      <p className="text-gray-500">No pending requests</p>
                    </div>
                  )}

                  <div className="space-y-3">
                    {matchRequests.incoming.map((req: any) => (
                      <div key={req._id} className="bg-white rounded-2xl border border-gray-200 p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-bold shrink-0">
                              {req.otherUser.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{req.otherUser.name}</p>
                              {req.otherProfile?.age && (
                                <p className="text-sm text-gray-500">{req.otherProfile.age} yrs</p>
                              )}
                              {req.message && (
                                <p className="text-sm text-gray-600 mt-2 bg-gray-50 rounded-lg p-3 italic">
                                  &ldquo;{req.message}&rdquo;
                                </p>
                              )}
                              {req.compatibilityScore !== undefined && (
                                <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                                  <Sparkles className="w-3 h-3 text-orange-400" />
                                  Compatibility: {req.compatibilityScore}/11
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <Button
                              onClick={() => handleRespond(req._id, true)}
                              className="gap-1.5 bg-green-500 hover:bg-green-600 text-white rounded-xl"
                              size="sm"
                            >
                              <Check className="w-4 h-4" /> Accept
                            </Button>
                            <Button
                              onClick={() => handleRespond(req._id, false)}
                              variant="outline"
                              className="gap-1.5 rounded-xl text-red-500 border-red-200 hover:bg-red-50"
                              size="sm"
                            >
                              <X className="w-4 h-4" /> Decline
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Outgoing */}
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Send className="w-5 h-5 text-orange-500" />
                    Sent Requests
                    {matchRequests.outgoing.length > 0 && (
                      <span className="text-xs font-normal text-gray-400">({matchRequests.outgoing.length})</span>
                    )}
                  </h2>

                  {matchRequests.outgoing.length === 0 && (
                    <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
                      <p className="text-gray-500">No sent requests</p>
                    </div>
                  )}

                  <div className="space-y-3">
                    {matchRequests.outgoing.map((req: any) => (
                      <div key={req._id} className="bg-white rounded-2xl border border-gray-200 p-5">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold shrink-0">
                              {req.otherUser.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{req.otherUser.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                {req.status === "pending" && (
                                  <span className="inline-flex items-center gap-1 text-xs text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">
                                    <Clock className="w-3 h-3" /> Pending
                                  </span>
                                )}
                                {req.status === "accepted" && (
                                  <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                                    <Check className="w-3 h-3" /> Accepted
                                  </span>
                                )}
                                {req.status === "rejected" && (
                                  <span className="inline-flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                                    <X className="w-3 h-3" /> Declined
                                  </span>
                                )}
                                {req.status === "cancelled" && (
                                  <span className="inline-flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2 py-0.5 rounded-full">
                                    <Ban className="w-3 h-3" /> Cancelled
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {req.status === "pending" && (
                            <Button
                              onClick={() => handleCancel(req._id)}
                              variant="outline"
                              size="sm"
                              className="rounded-xl text-gray-500"
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                        {req.compatibilityScore !== undefined && (
                          <div className="flex items-center gap-1 mt-3 text-xs text-gray-400">
                            <Sparkles className="w-3 h-3 text-orange-400" />
                            Compatibility: {req.compatibilityScore}/11
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── MATCHES TAB ─── */}
        {activeTab === "matches" && (
          <div>
            {myMatches === undefined && (
              <div className="text-center py-20">
                <div className="inline-flex items-center gap-3 text-gray-400">
                  <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                  Loading matches...
                </div>
              </div>
            )}

            {myMatches && myMatches.length === 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserCheck className="w-8 h-8 text-orange-300" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No matches yet</h3>
                <p className="text-gray-500 max-w-md mx-auto mb-6">
                  Discover travelers and send match requests to start building your travel crew.
                </p>
                <Button
                  onClick={() => setActiveTab("discover")}
                  className="gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
                >
                  <Compass className="w-4 h-4" />
                  Find Travelers
                </Button>
              </div>
            )}

            {myMatches && myMatches.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myMatches.map((m: any) => (
                  <div
                    key={m.matchId}
                    className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:border-orange-200 transition-all"
                  >
                    <div className="h-20 bg-gradient-to-r from-green-400 to-emerald-500" />
                    <div className="px-5 pb-5 -mt-10">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-bold text-xl border-4 border-white shadow-md mx-auto">
                        {m.user.name.charAt(0)}
                      </div>

                      <div className="text-center mt-2">
                        <h3 className="text-lg font-bold text-gray-900">{m.user.name}</h3>
                        {m.profile?.age && m.profile?.homeCity && (
                          <p className="text-sm text-gray-500">
                            {m.profile.age} yrs · {m.profile.homeCity}
                          </p>
                        )}
                      </div>

                      {m.profile?.bio && (
                        <p className="text-sm text-gray-600 text-center mt-2 line-clamp-2">{m.profile.bio}</p>
                      )}

                      {m.compatibilityScore !== undefined && (
                        <div className="flex items-center justify-center gap-1 mt-3 text-xs text-gray-400">
                          <Sparkles className="w-3 h-3 text-orange-400" />
                          Compatibility: {m.compatibilityScore}/11
                        </div>
                      )}

                      <div className="mt-4">
                        <Button
                          className="w-full gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
                          disabled={openingChat}
                          onClick={async () => {
                            setOpeningChat(true);
                            try {
                              const chatId = await getOrCreateChat({ otherUserId: m.user._id });
                              router.push(`/tripmate/chat/${chatId}`);
                            } catch (e: any) {
                              alert(e.message || "Failed to open chat.");
                              setOpeningChat(false);
                            }
                          }}
                        >
                          {openingChat ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Opening...</>
                          ) : (
                            <><MessageCircle className="w-4 h-4" /> Chat</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── SEND REQUEST MODAL ─── */}
      {showRequestModal && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => { setShowRequestModal(null); setRequestMessage(""); }}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold text-gray-900 mb-1">Send Match Request</h2>
            <p className="text-sm text-gray-500 mb-6">
              Send a request to <span className="font-semibold text-gray-700">{showRequestModal.name}</span>
            </p>

            <div className="space-y-4">
              <div>
                <Label htmlFor="request-message">Message (optional)</Label>
                <textarea
                  id="request-message"
                  placeholder="Hey! I'm planning a trip to Manali next month, looks like we have similar travel styles. Want to connect?"
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none resize-none min-h-[100px]"
                  maxLength={500}
                />
                <p className="text-xs text-gray-400 mt-1 text-right">{requestMessage.length}/500</p>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => { setShowRequestModal(null); setRequestMessage(""); }}
                  className="flex-1 rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSendRequest}
                  disabled={sendingRequest}
                  className="flex-1 gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
                >
                  {sendingRequest ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</>
                  ) : (
                    <><Send className="w-4 h-4" /> Send Request</>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
