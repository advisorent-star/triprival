"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@/components/safeClerk";
import { useSyncUser } from "@/components/useSyncUser";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ShareButton } from "@/components/ShareButton";
import {
  Users,
  ArrowLeft,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  Minus,
  Plus,
  X,
  Mountain,
  Flame,
  Building2,
  Sparkles,
  IndianRupee,
  Trash2,
  Loader2,
  Calendar,
} from "lucide-react";
import Link from "next/link";

const regionLabels: Record<string, string> = {
  uttarakhand: "Uttarakhand",
  himachal: "Himachal Pradesh",
};

const categoryLabels: Record<string, string> = {
  bachelor: "Bachelor Trip",
  corporate: "Corporate Offsite",
  mixed: "Mixed Group",
};

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  planning: { label: "Planning", color: "text-yellow-700", bg: "bg-yellow-100 border-yellow-300" },
  booking: { label: "Booking", color: "text-blue-700", bg: "bg-blue-100 border-blue-300" },
  confirmed: { label: "Confirmed", color: "text-green-700", bg: "bg-green-100 border-green-300" },
  completed: { label: "Completed", color: "text-emerald-700", bg: "bg-emerald-100 border-emerald-300" },
  cancelled: { label: "Cancelled", color: "text-red-700", bg: "bg-red-100 border-red-300" },
};

const voteConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  available: { icon: <ThumbsUp className="w-4 h-4" />, color: "text-green-600 bg-green-50 border-green-200", label: "Can make it" },
  maybe: { icon: <Minus className="w-4 h-4" />, color: "text-yellow-600 bg-yellow-50 border-yellow-200", label: "Maybe" },
  unavailable: { icon: <ThumbsDown className="w-4 h-4" />, color: "text-red-600 bg-red-50 border-red-200", label: "Can't make it" },
};

const TABS = ["overview", "dates", "members"] as const;
type Tab = typeof TABS[number];

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isSignedIn } = useUser();
  const dbUser = useSyncUser();
  const groupId = params.groupId as string;

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [copiedCode, setCopiedCode] = useState(false);
  const [dietaryPref, setDietaryPref] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");

  const group = useQuery(api.groups.getGroup, { groupId: groupId as any });
  const dateVoteSummary = useQuery(api.groups.getDateVoteSummary, { groupId: groupId as any });
  const dateVotes = useQuery(api.groups.getDateVotes, { groupId: groupId as any });

  const voteOnDates = useMutation(api.groups.voteOnDates);
  const updatePreferences = useMutation(api.groups.updateMemberPreferences);
  const selectTrip = useMutation(api.groups.selectTripForGroup);

  const trips = useQuery(api.bookings.listOpenTrips);
  const leaveGroup = useMutation(api.groups.leaveGroup);

  const isOrganizer = group && dbUser && group.organizerId === dbUser._id;
  const currentUserMember = group?.members?.find((m: any) => dbUser && m.userId === dbUser._id);

  const copyInviteCode = () => {
    if (group) {
      navigator.clipboard.writeText(group.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleLeave = async () => {
    if (!confirm("Are you sure you want to leave this group?")) return;
    await leaveGroup({ groupId: groupId as any });
    router.push("/groups");
  };

  if (group === undefined) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-gray-400">
          <div className="inline-flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
            Loading group...
          </div>
        </div>
      </div>
    );
  }

  if (group === null || !currentUserMember) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Group not found</h2>
          <p className="text-gray-500 mb-6">This group may not exist or you don't have access.</p>
          <Link href="/groups" className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to My Groups
          </Link>
        </div>
      </div>
    );
  }

  const statusCfg = statusConfig[group.status] ?? statusConfig.planning;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/groups" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to Groups
        </Link>

        <div className="flex flex-col md:flex-row gap-6 mb-8">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusCfg.bg} ${statusCfg.color}`}>
                {statusCfg.label}
              </span>
              {group.region && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                  <Mountain className="w-3 h-3" /> {regionLabels[group.region]}
                </span>
              )}
              {group.category && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                  {group.category === "bachelor" ? <Flame className="w-3 h-3" /> : group.category === "corporate" ? <Building2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                  {categoryLabels[group.category]}
                </span>
              )}
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-2">{group.name}</h1>
            {group.description && (
              <p className="text-gray-600 mb-4">{group.description}</p>
            )}

            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-orange-400" />
                {group.members.length}/{group.maxMembers} members
              </span>
              {group.budgetMax && (
                <span className="flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4 text-orange-400" />
                  {formatCurrency(group.budgetMin ?? 0)}–{formatCurrency(group.budgetMax)}/person
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center gap-3">
              <code className="text-lg font-mono font-bold text-orange-600 tracking-wider">{group.inviteCode}</code>
              <Button variant="ghost" size="sm" onClick={copyInviteCode} className="gap-1.5">
                {copiedCode ? <><Check className="w-4 h-4" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy</>}
              </Button>
            </div>
            <ShareButton
              url={typeof window !== "undefined" ? `${window.location.origin}/groups/${groupId}?join=${group?.inviteCode}` : ""}
              text={`🏔️ Join my trip group "${group.name}" on TripRival!`}
              size="sm"
            />
            {!isOrganizer && (
              <Button variant="outline" size="sm" onClick={handleLeave} className="gap-1.5 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50">
                Leave Group
              </Button>
            )}
          </div>
        </div>

        <div className="flex gap-2 mb-6 border-b border-gray-200">
          {TABS.map((tab) => (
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

        {activeTab === "overview" && (
          <OverviewTab group={group} dbUser={dbUser} trips={trips} selectTrip={selectTrip} isOrganizer={isOrganizer} />
        )}

        {activeTab === "dates" && (
          <DatesTab
            group={group}
            dateVoteSummary={dateVoteSummary}
            dateVotes={dateVotes}
            voteOnDates={voteOnDates}
            dbUser={dbUser}
          />
        )}

        {activeTab === "members" && (
          <MembersTab
            group={group}
            dbUser={dbUser}
            isOrganizer={isOrganizer}
            updatePreferences={updatePreferences}
            dietaryPref={dietaryPref}
            setDietaryPref={setDietaryPref}
            emergencyContact={emergencyContact}
            setEmergencyContact={setEmergencyContact}
          />
        )}
      </div>
    </div>
  );
}

function OverviewTab({ group, trips, selectTrip, isOrganizer }: any) {
  const [selectedTripId, setSelectedTripId] = useState("");
  const costSplit = useQuery(api.groups.getCostSplit, { groupId: group._id });

  if (group.tripId) {
    return (
      <div className="space-y-6">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <h3 className="font-semibold text-green-800 mb-1">Trip Selected!</h3>
          <p className="text-sm text-green-700">This group has selected a trip. Head to the booking page to reserve your seats.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {group.status === "planning" && isOrganizer && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Select a Trip for Your Group</h3>
          <p className="text-sm text-gray-500 mb-4">
            Once everyone has voted on dates, pick a trip that matches your group's preferences.
          </p>

          {trips === undefined ? (
            <div className="text-center py-8 text-gray-400">Loading trips...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto">
              {trips
                ?.filter((t: any) => {
                  if (group.region && t.region !== group.region) return false;
                  if (group.category && t.category !== group.category) return false;
                  return t.status === "open";
                })
                .map((trip: any) => (
                  <button
                    key={trip._id}
                    onClick={() => setSelectedTripId(trip._id)}
                    className={`text-left p-4 rounded-xl border-2 transition-all ${
                      selectedTripId === trip._id
                        ? "border-orange-500 bg-orange-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {trip.imageUrl && (
                      <div className="h-24 rounded-lg bg-gray-200 bg-cover bg-center mb-3" style={{ backgroundImage: `url(${trip.imageUrl})` }} />
                    )}
                    <h4 className="font-semibold text-gray-900 text-sm">{trip.title}</h4>
                    <p className="text-xs text-gray-500">{trip.destination} · {formatCurrency(trip.pricePerSeat)}/person</p>
                    <p className="text-xs text-gray-400 mt-1">{formatDate(trip.startDate)} — {formatDate(trip.endDate)}</p>
                  </button>
                ))}
            </div>
          )}

          {selectedTripId && (
            <div className="mt-4 flex justify-end">
              <Button
                onClick={async () => {
                  await selectTrip({ groupId: group._id, tripId: selectedTripId as any });
                }}
                className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
              >
                Confirm Trip Selection
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Cost Splitter</h3>

        {costSplit === undefined ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm py-2">
            <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
            Calculating...
          </div>
        ) : !costSplit.tripSelected ? (
          <div className="bg-gray-50 rounded-lg p-4 text-center text-gray-500 text-sm">
            Select a trip to see cost split estimates
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-4 border border-orange-100">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-600">Trip</span>
                <span className="text-sm font-medium text-gray-900">{costSplit.tripTitle}</span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-600">Destination</span>
                <span className="text-sm font-medium text-gray-900">{costSplit.tripDestination}</span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-600">Price per person</span>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(costSplit.pricePerPerson)}</span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-600">Deposit per person</span>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(costSplit.depositPerPerson)}</span>
              </div>
              <div className="border-t border-orange-200 mt-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-900">Total for {costSplit.payingMembers} paying member{costSplit.payingMembers !== 1 ? "s" : ""}</span>
                  <span className="text-lg font-bold text-orange-600">{formatCurrency(costSplit.totalCost)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
                  <span>Total deposit</span>
                  <span>{formatCurrency(costSplit.totalDeposit)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Balance after deposit</span>
                  <span>{formatCurrency(costSplit.balanceTotal)}</span>
                </div>
              </div>
            </div>

            {costSplit.exemptCount > 0 && (
              <p className="text-xs text-gray-400 text-center">
                {costSplit.exemptCount} member{costSplit.exemptCount !== 1 ? "s" : ""} exempted from payment
              </p>
            )}

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-gray-700">Per-Member Breakdown</h4>
              {costSplit.members.map((m: any) => (
                <div key={m.memberId} className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm text-gray-800">{m.name}</span>
                    {m.isExempted && (
                      <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">Exempted</span>
                    )}
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {m.isExempted ? "—" : formatCurrency(costSplit.pricePerPerson)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DatesTab({ group, dateVoteSummary, dateVotes, voteOnDates, dbUser }: any) {
  type VoteChoice = "available" | "maybe" | "unavailable";

  const [proposedDates, setProposedDates] = useState<string[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteChoice>>({});
  const [isSubmittingVotes, setIsSubmittingVotes] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const addDateOption = () => {
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 14);
    setProposedDates((prev) => [...prev, defaultDate.toISOString().split("T")[0]]);
  };

  const removeDateOption = (index: number) => {
    const removed = proposedDates[index];
    setProposedDates((prev) => prev.filter((_, i) => i !== index));
    setVotes((prev) => {
      const next = { ...prev };
      delete next[removed];
      return next;
    });
  };

  const updateDateOption = (index: number, value: string) => {
    const oldVal = proposedDates[index];
    setProposedDates((prev) => prev.map((d, i) => (i === index ? value : d)));
    if (votes[oldVal]) {
      setVotes((prev) => {
        const next = { ...prev };
        next[value] = next[oldVal];
        delete next[oldVal];
        return next;
      });
    }
  };

  const setVoteForDate = (dateStr: string, vote: VoteChoice) => {
    setVotes((prev) => ({ ...prev, [dateStr]: prev[dateStr] === vote ? "" as any : vote }));
  };

  const handleSubmitVotes = async () => {
    if (proposedDates.length === 0) return;
    setIsSubmittingVotes(true);
    try {
      const allVotes = proposedDates
        .filter((d) => votes[d])
        .map((d) => ({
          dateOption: new Date(d).getTime(),
          vote: votes[d] as VoteChoice,
        }));

      if (allVotes.length === 0) {
        alert("Please vote on at least one date before submitting.");
        setIsSubmittingVotes(false);
        return;
      }

      await voteOnDates({ groupId: group._id, votes: allVotes });
      setSubmitted(true);
    } catch (error: any) {
      alert(error.message || "Failed to submit votes.");
    } finally {
      setIsSubmittingVotes(false);
    }
  };

  const clearAllVotes = () => {
    setProposedDates([]);
    setVotes({});
    setSubmitted(false);
  };

  return (
    <div className="space-y-6">
      {dateVoteSummary && dateVoteSummary.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Date Vote Results</h3>
          <p className="text-sm text-gray-500 mb-4">Best dates are shown first based on member availability</p>
          <div className="space-y-3">
            {dateVoteSummary.map((result: any) => (
              <div key={result.dateOption} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                <div>
                  <p className="font-medium text-gray-900">{formatDate(result.dateOption)}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(result.dateOption).toLocaleDateString("en-IN", { weekday: "long" })}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1 text-green-600">
                    <ThumbsUp className="w-3.5 h-3.5" /> {result.available}
                  </span>
                  <span className="flex items-center gap-1 text-yellow-600">
                    <Minus className="w-3.5 h-3.5" /> {result.maybe}
                  </span>
                  <span className="flex items-center gap-1 text-red-600">
                    <ThumbsDown className="w-3.5 h-3.5" /> {result.unavailable}
                  </span>
                  <span className="font-semibold text-orange-600 ml-2">
                    Score: {result.score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {dateVotes && dateVotes.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Member Votes</h3>
          <div className="space-y-2">
{(() => {
                const memberMap = new Map<string, string>();
                dateVotes?.forEach((v: any) => memberMap.set(v.userId as string, v.userName as string));
                return Array.from(memberMap.entries()).map(([userId, userName]) => {
              const userVotes = dateVotes.filter((v: any) => v.userId === userId);
              return (
                <div key={userId} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
                  <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 text-sm font-semibold">
                    {userName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{userName}</p>
                    <div className="flex gap-1.5 mt-0.5">
                      {userVotes.map((v: any) => {
                        const cfg = voteConfig[v.vote];
                        return (
                          <span key={v.dateOption} className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full border ${cfg.color}`}>
                            {cfg.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
                });
              })()}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Propose &amp; Vote on Dates</h3>
        <p className="text-sm text-gray-500 mb-4">Add date options and vote on each one</p>

        {proposedDates.length === 0 && !submitted && (
          <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <Calendar className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500 mb-4">
              No dates proposed yet. Add some date options to get started.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addDateOption}
              className="gap-1.5 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Date
            </Button>
          </div>
        )}

        {proposedDates.length > 0 && (
          <>
            <div className="space-y-3 mb-4">
              {proposedDates.map((dateStr, index) => {
                const currentVote = votes[dateStr];
                const dateObj = new Date(dateStr);
                return (
                  <div key={index} className="border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="date"
                          value={dateStr}
                          onChange={(e) => updateDateOption(index, e.target.value)}
                          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-900"
                        />
                        <span className="text-xs text-gray-400">
                          {dateObj.toLocaleDateString("en-IN", { weekday: "long" })}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDateOption(index)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      {(["available", "maybe", "unavailable"] as VoteChoice[]).map((option) => {
                        const isActive = currentVote === option;
                        const optionStyles: Record<VoteChoice, { active: string; inactive: string; label: string }> = {
                          available: {
                            active: "bg-green-600 text-white border-green-600 shadow-sm",
                            inactive: "bg-white text-gray-600 border-gray-300 hover:border-green-400 hover:text-green-600",
                            label: "Can make it",
                          },
                          maybe: {
                            active: "bg-yellow-500 text-white border-yellow-500 shadow-sm",
                            inactive: "bg-white text-gray-600 border-gray-300 hover:border-yellow-400 hover:text-yellow-600",
                            label: "Maybe",
                          },
                          unavailable: {
                            active: "bg-red-500 text-white border-red-500 shadow-sm",
                            inactive: "bg-white text-gray-600 border-gray-300 hover:border-red-400 hover:text-red-600",
                            label: "Can't make it",
                          },
                        };
                        const s = optionStyles[option];
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setVoteForDate(dateStr, option)}
                            className={`flex-1 text-xs font-medium px-3 py-2 rounded-lg border transition-all ${
                              isActive ? s.active : s.inactive
                            }`}
                          >
                            {option === "available" && <ThumbsUp className="w-3.5 h-3.5 inline mr-1" />}
                            {option === "maybe" && <Minus className="w-3.5 h-3.5 inline mr-1" />}
                            {option === "unavailable" && <ThumbsDown className="w-3.5 h-3.5 inline mr-1" />}
                            {s.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addDateOption}
                className="gap-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Another Date
              </Button>

              <div className="flex-1" />

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearAllVotes}
                className="gap-1.5 rounded-xl text-gray-500"
              >
                <X className="w-3.5 h-3.5" />
                Clear All
              </Button>

              <Button
                onClick={handleSubmitVotes}
                disabled={isSubmittingVotes}
                className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
              >
                {isSubmittingVotes ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting...
                  </span>
                ) : (
                  "Submit Votes"
                )}
              </Button>
            </div>
          </>
        )}

        {submitted && proposedDates.length === 0 && (
          <div className="text-center py-6">
            <Check className="w-10 h-10 text-green-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-900">Votes submitted successfully!</p>
            <p className="text-xs text-gray-500 mt-1">Your votes have been recorded. Results update in real-time above.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addDateOption}
              className="mt-4 gap-1.5 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" />
              Propose More Dates
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function MembersTab({ group, dbUser, isOrganizer, updatePreferences, dietaryPref, setDietaryPref, emergencyContact, setEmergencyContact }: any) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Members ({group.members.length}/{group.maxMembers})
          </h3>
          {isOrganizer && (
            <div className="flex items-center gap-2">
              <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">{group.inviteCode}</code>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {group.members.map((member: any) => (
            <div key={member._id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-semibold text-sm">
                  {member.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">
                    {member.name}
                    {member.role === "organizer" && (
                      <span className="ml-1.5 text-xs bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full">Organizer</span>
                    )}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    {member.dietaryPreferences && (
                      <span className="text-green-600">🥗 {member.dietaryPreferences}</span>
                    )}
                    <span className={`${member.paymentStatus === "pending" ? "text-yellow-600" : member.paymentStatus === "deposit_paid" ? "text-blue-600" : member.paymentStatus === "fully_paid" ? "text-green-600" : "text-gray-400"}`}>
                      {member.paymentStatus === "pending" ? "⏳ Payment pending" : member.paymentStatus === "deposit_paid" ? "💰 Deposit paid" : member.paymentStatus === "fully_paid" ? "✅ Fully paid" : member.paymentStatus === "exempted" ? "🆓 Exempted" : ""}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {group.members.some((m: any) => m.dietaryPreferences) && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-xs font-semibold text-green-800 mb-1">🥗 Dietary Requirements Summary</p>
            <p className="text-xs text-green-700">
              {group.members
                .filter((m: any) => m.dietaryPreferences)
                .map((m: any) => `${m.name}: ${m.dietaryPreferences}`)
                .join(" · ")}
            </p>
            <p className="text-xs text-green-600 mt-1">This info will be shared with the trip operator for meal planning.</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Preferences</h3>
        <p className="text-sm text-gray-500 mb-4">Help the group plan meals and emergency contacts</p>

        <div className="space-y-3">
          <div>
            <Label htmlFor="dietary">Dietary Preferences / Allergies</Label>
            <Input
              id="dietary"
              placeholder="e.g. Vegetarian, Nut allergy, No onions"
              value={dietaryPref}
              onChange={(e) => setDietaryPref(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="emergency">Emergency Contact</Label>
            <Input
              id="emergency"
              placeholder="Phone number of emergency contact"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              className="mt-1"
            />
          </div>
          <Button
            onClick={async () => {
              await updatePreferences({
                groupId: group._id,
                dietaryPreferences: dietaryPref || undefined,
                emergencyContact: emergencyContact || undefined,
              });
            }}
            className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
          >
            Save Preferences
          </Button>
        </div>
      </div>
    </div>
  );
}