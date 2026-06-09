"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { Navbar } from "@/components/Navbar";
import { useSyncUser } from "@/components/useSyncUser";
import { useUser, SignInButton } from "@/components/safeClerk";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Users,
  Plus,
  Compass,
  Mountain,
  Search,
  Copy,
  Check,
  Flame,
  Building2,
  Sparkles,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type Region = "uttarakhand" | "himachal";
type Category = "bachelor" | "corporate" | "mixed";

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
  bachelor: <Flame className="w-4 h-4" />,
  corporate: <Building2 className="w-4 h-4" />,
  mixed: <Sparkles className="w-4 h-4" />,
};

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  planning: { label: "Planning", color: "text-yellow-700", bg: "bg-yellow-100" },
  booking: { label: "Booking", color: "text-blue-700", bg: "bg-blue-100" },
  confirmed: { label: "Confirmed", color: "text-green-700", bg: "bg-green-100" },
  completed: { label: "Completed", color: "text-emerald-700", bg: "bg-emerald-100" },
  cancelled: { label: "Cancelled", color: "text-red-700", bg: "bg-red-100" },
};

export default function GroupsPage() {
  const { isSignedIn } = useUser();
  const dbUser = useSyncUser();
  const router = useRouter();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"my-groups" | "discover">("my-groups");
  const [discoverRegion, setDiscoverRegion] = useState<"" | "uttarakhand" | "himachal">("");
  const [discoverCategory, setDiscoverCategory] = useState<"" | "bachelor" | "corporate" | "mixed">("");
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const myGroups = useQuery(
    api.groups.getMyGroups,
    dbUser ? { userId: dbUser._id } : "skip"
  );

  const publicGroups = useQuery(
    api.groups.getPublicGroups,
    {
      region: discoverRegion || undefined,
      category: discoverCategory || undefined,
    }
  );

  const createGroup = useMutation(api.groups.createGroup);
  const joinGroup = useMutation(api.groups.joinGroup);
  const joinPublicGroup = useMutation(api.groups.joinPublicGroup);

  const [newGroup, setNewGroup] = useState({
    name: "",
    description: "",
    region: "" as Region | "",
    category: "" as Category | "",
    maxMembers: 8,
    isPublic: false,
  });

  const handleCreate = async () => {
    if (!newGroup.name.trim()) return;
    await createGroup({
      name: newGroup.name,
      description: newGroup.description || undefined,
      region: newGroup.region || undefined,
      category: newGroup.category || undefined,
      maxMembers: newGroup.maxMembers,
      isPublic: newGroup.isPublic,
      budgetMin: undefined,
      budgetMax: undefined,
      dateRangeStart: undefined,
      dateRangeEnd: undefined,
    });
    setShowCreateModal(false);
    setNewGroup({ name: "", description: "", region: "", category: "", maxMembers: 8, isPublic: false });
  };

  const handleJoin = async () => {
    if (!inviteCode.trim()) return;
    try {
      await joinGroup({ inviteCode: inviteCode.trim().toUpperCase(), dietaryPreferences: undefined, emergencyContact: undefined });
      setShowJoinModal(false);
      setInviteCode("");
    } catch (e: any) {
      alert(e.message || "Failed to join group");
    }
  };

  const copyInviteCode = (code: string, groupId: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(groupId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="w-10 h-10 text-orange-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Plan Together, Travel Better</h1>
          <p className="text-gray-500 text-lg mb-8 max-w-md mx-auto">
            Create a group, vote on dates, split costs, and book — all in one place. No more WhatsApp chaos.
          </p>
          <SignInButton mode="modal">
            <Button size="lg" className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold shadow-lg shadow-orange-500/20 rounded-xl px-8">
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
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Groups</h1>
            <p className="text-gray-500 mt-1">Plan trips with your squad — no more WhatsApp chaos</p>
          </div>
          {activeView === "my-groups" && (
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowJoinModal(true)}
                className="gap-2 rounded-xl"
              >
                <Search className="w-4 h-4" />
                Join Group
              </Button>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/20 rounded-xl"
              >
                <Plus className="w-4 h-4" />
                Create Group
              </Button>
            </div>
          )}
        </div>

        <div className="flex gap-2 mb-8 border-b border-gray-200">
          <button
            onClick={() => setActiveView("my-groups")}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-all ${
              activeView === "my-groups"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Users className="w-4 h-4 inline mr-1.5" />
            My Groups
          </button>
          <button
            onClick={() => setActiveView("discover")}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-all ${
              activeView === "discover"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Compass className="w-4 h-4 inline mr-1.5" />
            Discover
          </button>
        </div>

        {activeView === "my-groups" && (
          <>
            {myGroups === undefined && (
              <div className="text-center py-20">
                <div className="inline-flex items-center gap-3 text-gray-400">
                  <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                  Loading groups...
                </div>
              </div>
            )}

            {myGroups && myGroups.length === 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-gray-300" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No groups yet</h3>
                <p className="text-gray-500 mb-6 max-w-md mx-auto">
                  Create a group for your next trip or join one with an invite code. Plan dates, split costs, and book together.
                </p>
                <div className="flex justify-center gap-3">
                  <Button
                    onClick={() => setShowCreateModal(true)}
                    className="gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
                  >
                    <Plus className="w-4 h-4" />
                    Create Your First Group
                  </Button>
                </div>
              </div>
            )}

            {myGroups && myGroups.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(myGroups as any[]).map((group: any) => {
                  const status = statusConfig[group.status] ?? statusConfig.planning;
                  const memberCount = group.members?.length ?? 1;

                  return (
                    <Link
                      key={group._id}
                      href={`/groups/${group._id}`}
                      className="block bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:border-orange-200 transition-all group"
                    >
                      <div className={`h-3 ${group.region === "uttarakhand" ? "bg-gradient-to-r from-emerald-400 to-green-500" : group.region === "himachal" ? "bg-gradient-to-r from-sky-400 to-indigo-500" : "bg-gradient-to-r from-orange-400 to-amber-500"}`} />

                      <div className="p-5">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="text-lg font-bold text-gray-900 group-hover:text-orange-600 transition-colors line-clamp-1">
                            {group.name}
                          </h3>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${status.bg} ${status.color}`}>
                            {status.label}
                          </span>
                        </div>

                        {group.description && (
                          <p className="text-sm text-gray-500 line-clamp-2 mb-3">{group.description}</p>
                        )}

                        <div className="flex flex-wrap gap-2 mb-4">
                          {group.region && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                              <Mountain className="w-3 h-3" />
                              {regionLabels[group.region]}
                            </span>
                          )}
                          {group.category && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                              {categoryIcons[group.category]}
                              {categoryLabels[group.category]}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4 text-orange-400" />
                              {memberCount}/{group.maxMembers}
                            </span>
                            {group.budgetMax && (
                              <span className="flex items-center gap-1">
                                {formatCurrency(group.budgetMin ?? 0)}–{formatCurrency(group.budgetMax)}
                              </span>
                            )}
                          </div>

                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              copyInviteCode(group.inviteCode, group._id);
                            }}
                            className="flex items-center gap-1 text-xs text-gray-400 hover:text-orange-500 transition-colors"
                          >
                            {copiedId === group._id ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                {group.inviteCode}
                              </>
                            )}
                          </button>
                        </div>

                        {group.memberRole && (
                          <div className="mt-3 text-xs text-gray-400">
                            You are {group.memberRole === "organizer" ? "the organizer" : "a member"}
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}

                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex flex-col items-center justify-center bg-white rounded-2xl border-2 border-dashed border-gray-300 hover:border-orange-400 hover:bg-orange-50 transition-all min-h-[200px] p-6 group"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-100 group-hover:bg-orange-100 flex items-center justify-center mb-3 transition-colors">
                    <Plus className="w-6 h-6 text-gray-400 group-hover:text-orange-500 transition-colors" />
                  </div>
                  <span className="font-medium text-gray-500 group-hover:text-orange-600 transition-colors">Create New Group</span>
                </button>
              </div>
            )}
          </>
        )}

        {activeView === "discover" && (
          <div>
            <div className="flex flex-wrap gap-3 mb-6">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Region:</span>
                {["", "uttarakhand", "himachal"].map((r) => (
                  <button
                    key={r}
                    onClick={() => setDiscoverRegion(r as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      discoverRegion === r
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {r === "" ? "All" : regionLabels[r]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Type:</span>
                {["", "bachelor", "corporate", "mixed"].map((c) => (
                  <button
                    key={c}
                    onClick={() => setDiscoverCategory(c as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      discoverCategory === c
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {c === "" ? "All" : categoryLabels[c]}
                  </button>
                ))}
              </div>
            </div>

            {publicGroups === undefined && (
              <div className="text-center py-20">
                <div className="inline-flex items-center gap-3 text-gray-400">
                  <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                  Finding groups...
                </div>
              </div>
            )}

            {publicGroups && publicGroups.length === 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Compass className="w-8 h-8 text-orange-300" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No open groups found</h3>
                <p className="text-gray-500 mb-2 max-w-md mx-auto">
                  No public groups match your filters. Try expanding your search or create your own group.
                </p>
                <Button
                  onClick={() => {
                    setActiveView("my-groups");
                    setShowCreateModal(true);
                  }}
                  className="mt-4 gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
                >
                  <Plus className="w-4 h-4" />
                  Create a Group
                </Button>
              </div>
            )}

            {publicGroups && publicGroups.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(publicGroups as any[]).map((group: any) => {
                  const memberCount = group.memberCount ?? 0;
                  const spotsLeft = group.spotsLeft ?? 0;

                  return (
                    <div
                      key={group._id}
                      className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:border-orange-200 transition-all flex flex-col"
                    >
                      <div className={`h-3 ${group.region === "uttarakhand" ? "bg-gradient-to-r from-emerald-400 to-green-500" : group.region === "himachal" ? "bg-gradient-to-r from-sky-400 to-indigo-500" : "bg-gradient-to-r from-orange-400 to-amber-500"}`} />

                      <div className="p-5 flex-1 flex flex-col">
                        <h3 className="text-lg font-bold text-gray-900 line-clamp-1 mb-1">
                          {group.name}
                        </h3>

                        {group.description && (
                          <p className="text-sm text-gray-500 line-clamp-2 mb-3">{group.description}</p>
                        )}

                        <div className="flex flex-wrap gap-2 mb-3">
                          {group.region && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                              <Mountain className="w-3 h-3" />
                              {regionLabels[group.region]}
                            </span>
                          )}
                          {group.category && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                              {categoryIcons[group.category]}
                              {categoryLabels[group.category]}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4 text-orange-400" />
                            {memberCount}/{group.maxMembers}
                          </span>
                          {spotsLeft > 0 && (
                            <span className="text-green-600 font-medium">{spotsLeft} spot{spotsLeft > 1 ? "s" : ""} left</span>
                          )}
                          {group.budgetMax && (
                            <span className="flex items-center gap-1">
                              {formatCurrency(group.budgetMin ?? 0)}–{formatCurrency(group.budgetMax)}
                            </span>
                          )}
                        </div>

                        <div className="mt-auto">
                          <Button
                            onClick={async () => {
                              setJoiningId(group._id);
                              try {
                                const result = await joinPublicGroup({ groupId: group._id });
                                router.push(`/groups/${result.groupId}`);
                              } catch (e: any) {
                                alert(e.message || "Failed to join group");
                                setJoiningId(null);
                              }
                            }}
                            disabled={joiningId === group._id}
                            className="w-full gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
                          >
                            {joiningId === group._id ? (
                              <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Joining...
                              </>
                            ) : (
                              "Join Group"
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateGroupModal
          newGroup={newGroup}
          setNewGroup={setNewGroup}
          onSubmit={handleCreate}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {showJoinModal && (
        <JoinGroupModal
          inviteCode={inviteCode}
          setInviteCode={setInviteCode}
          onSubmit={handleJoin}
          onClose={() => setShowJoinModal(false)}
        />
      )}
    </div>
  );
}

function CreateGroupModal({
  newGroup,
  setNewGroup,
  onSubmit,
  onClose,
}: {
  newGroup: any;
  setNewGroup: (fn: (prev: any) => any) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Create a Group</h2>
        <p className="text-sm text-gray-500 mb-6">Start planning your next trip together</p>

        <div className="space-y-4">
          <div>
            <Label htmlFor="group-name">Group Name *</Label>
            <Input
              id="group-name"
              placeholder="e.g. Manali Bachelor Trip 🏔️"
              value={newGroup.name}
              onChange={(e) => setNewGroup((prev: any) => ({ ...prev, name: e.target.value }))}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="group-desc">Description (optional)</Label>
            <Input
              id="group-desc"
              placeholder="Weekend getaway for the squad"
              value={newGroup.description}
              onChange={(e) => setNewGroup((prev: any) => ({ ...prev, description: e.target.value }))}
              className="mt-1"
            />
          </div>

          <div>
            <Label>Region</Label>
            <div className="flex gap-2 mt-1">
              {(["uttarakhand", "himachal"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setNewGroup((prev: any) => ({ ...prev, region: prev.region === r ? "" : r }))}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    newGroup.region === r
                      ? "bg-orange-500 text-white shadow-md"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {regionLabels[r]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Trip Type</Label>
            <div className="flex gap-2 mt-1 flex-wrap">
              {(["bachelor", "corporate", "mixed"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setNewGroup((prev: any) => ({ ...prev, category: prev.category === c ? "" : c }))}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    newGroup.category === c
                      ? "bg-orange-500 text-white shadow-md"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {categoryIcons[c]}
                  {categoryLabels[c]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="max-members">Max Group Size</Label>
            <div className="flex items-center gap-3 mt-1">
              <button
                onClick={() => setNewGroup((prev: any) => ({ ...prev, maxMembers: Math.max(2, prev.maxMembers - 1) }))}
                className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
              >
                −
              </button>
              <span className="text-xl font-semibold w-8 text-center">{newGroup.maxMembers}</span>
              <button
                onClick={() => setNewGroup((prev: any) => ({ ...prev, maxMembers: Math.min(50, prev.maxMembers + 1) }))}
                className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center text-lg font-bold hover:bg-gray-50"
              >
                +
              </button>
              <span className="text-sm text-gray-500">people</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setNewGroup((prev: any) => ({ ...prev, isPublic: !prev.isPublic }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                newGroup.isPublic ? "bg-orange-500" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  newGroup.isPublic ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
            <div>
              <p className="text-sm font-medium text-gray-900">Open for strangers to join</p>
              <p className="text-xs text-gray-500">Let others find and join your group</p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl">
              Cancel
            </Button>
            <Button
              onClick={onSubmit}
              disabled={!newGroup.name.trim()}
              className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
            >
              Create Group
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function JoinGroupModal({
  inviteCode,
  setInviteCode,
  onSubmit,
  onClose,
}: {
  inviteCode: string;
  setInviteCode: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Join a Group</h2>
        <p className="text-sm text-gray-500 mb-6">Enter the invite code shared by the organizer</p>

        <div className="space-y-4">
          <div>
            <Label htmlFor="invite-code">Invite Code</Label>
            <Input
              id="invite-code"
              placeholder="e.g. ABCD1234"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className="mt-1 text-center text-lg tracking-widest font-mono uppercase"
              maxLength={8}
            />
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl">
              Cancel
            </Button>
            <Button
              onClick={onSubmit}
              disabled={inviteCode.length < 4}
              className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md rounded-xl"
            >
              Join Group
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}