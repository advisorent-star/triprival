# Phase 1: Foundation — Implementation Plan

## Overview

Build the data model, profile/survey UI, photo upload, and safety infrastructure for the "Find a Tripmate" feature.

---

## Task 1: Schema — Add New Tables

**File: `convex/schema.ts`**

### travelerProfiles (1:1 with users)

| Field | Type | Notes |
|-------|------|-------|
| userId | `v.id("users")` | Unique per user |
| bio | `v.optional(v.string())` | Short intro |
| age | `v.optional(v.number())` | 18+ |
| gender | `v.optional(v.union("male","female","other","prefer_not_to_say"))` | |
| homeCity | `v.optional(v.string())` | |
| languages | `v.optional(v.array(v.string()))` | e.g. ["Hindi", "English"] |
| travelStyle | `v.optional(v.array(styleEnum))` | Multi-select |
| tripTypes | `v.optional(v.array(typeEnum))` | Multi-select |
| budgetRange | `v.optional(v.union("backpacker","mid_range","luxury"))` | |
| pacePreference | `v.optional(v.union("packed","moderate","slow"))` | |
| accommodationStyle | `v.optional(v.union("hostels","budget_hotels","premium","mixed"))` | |
| genderPreference | `v.optional(v.union("male","female","any"))` | One-directional |
| ageBracket | `v.optional(v.union("18_25","26_35","36_45","46_plus"))` | |
| socialLinks | `v.optional(v.array(v.object({platform: union("instagram","linkedin"), url: v.string()})))` | Verification proof |
| profilePhotoId | `v.optional(v.id("_storage"))` | Primary photo |
| tripPhotoIds | `v.optional(v.array(v.id("_storage")))` | Gallery from trips |
| surveyCompleted | `v.boolean()` | True once survey done |
| isVisibleForMatching | `v.boolean()` | Opt-in to be discoverable |
| createdAt | `v.number()` | |
| updatedAt | `v.number()` | |

**Indexes**: `by_userId` (unique), `by_visible`

### userBlocks (safety)

| Field | Type |
|-------|------|
| blockerId | `v.id("users")` |
| blockedId | `v.id("users")` |
| reason | `v.optional(v.string())` |
| createdAt | `v.number()` |

**Indexes**: `by_blockerId`, `by_blockedId`, `by_blockerId_blockedId` (unique)

### reports (safety + admin)

| Field | Type |
|-------|------|
| reporterId | `v.id("users")` |
| reportedUserId | `v.id("users")` |
| reason | `v.union("inappropriate","fake_profile","harassment","spam","other")` |
| description | `v.optional(v.string())` |
| status | `v.union("pending","reviewed","resolved","dismissed")` |
| adminNote | `v.optional(v.string())` |
| createdAt | `v.number()` |
| resolvedAt | `v.optional(v.number())` |

**Indexes**: `by_status`, `by_reporterId`, `by_reportedUserId`

---

## Task 2: Profile Convex Functions

**New file: `convex/travelProfiles.ts`**

### Mutations

| Function | Args | Purpose |
|----------|------|---------|
| `createOrUpdateProfile` | All profile fields (optional) | Create or patch profile. If `surveyCompleted` passes true, marks survey done. |
| `generateUploadUrl` | — | Returns signed upload URL for profile photo |
| `addTripPhoto` | `storageId: Id<"_storage">` | Add to tripPhotoIds |
| `removeTripPhoto` | `storageId: Id<"_storage">` | Remove from tripPhotoIds |
| `setVisibility` | `isVisibleForMatching: boolean` | Toggle discoverability |

### Queries

| Function | Args | Purpose |
|----------|------|---------|
| `getMyProfile` | — | Get current user's profile (uses getCurrentUser) |
| `getProfileByUserId` | `userId: Id<"users">` | View another user's public profile |
| `hasCompletedSurvey` | — | Check if survey done (for prompting at trip creation) |

---

## Task 3: Block & Report Convex Functions

**New file: `convex/safety.ts`**

### Mutations

| Function | Args | Purpose |
|----------|------|---------|
| `blockUser` | `blockedId: Id<"users">, reason?: string` | Insert block |
| `unblockUser` | `blockedId: Id<"users">` | Delete block |
| `reportUser` | `reportedUserId, reason, description?` | Insert report |

### Queries

| Function | Args | Purpose |
|----------|------|---------|
| `isBlocked` | `blockedId: Id<"users">` | Check if blocked (for filtering matches) |
| `getMyBlocks` | — | List users I've blocked |
| `listReports` | `status?: string` | Admin only — list reports |
| `updateReportStatus` | `reportId, status, adminNote?` | Admin only — resolve |

---

## Task 4: Profile Page (Survey + Edit)

**New page: `src/app/profile/page.tsx`**

### What it contains:
1. **Profile photo upload** — Click to upload primary photo, add trip photos
2. **Bio** — Textarea, max 500 chars
3. **Basic info** — Age, gender, home city, languages
4. **Travel Survey** (the core) — Multi-select chips for:
   - Travel style (Spontaneous / Planned / Party / Chill / Adventure / Relaxed)
   - Trip types (Trekking / City Exploration / Road Trips / Beach / Wildlife / Cultural / Food)
   - Budget range (Backpacker / Mid-range / Luxury)
   - Pace preference (Packed itinerary / Moderate / Slow travel)
   - Accommodation style (Hostels / Budget Hotels / Premium / Mixed)
   - Gender preference for companion (Male / Female / Any)
   - Age bracket (18-25 / 26-35 / 36-45 / 46+)
5. **Social proof** — Optional Instagram/LinkedIn URLs
6. **Visibility toggle** — "Show my profile to other travelers"
7. **Save button**

### UI Pattern (follow existing style):
- Orange/amber gradient accent
- Chip-style multi-select buttons (matching groups page filter pattern)
- shadcn/ui inputs/textareas
- Save button: `bg-gradient-to-r from-orange-500 to-amber-500`
- Modal overlay for photo upload

---

## Task 5: Navbar Update

**File: `src/components/Navbar.tsx`**

Add a "Profile" link (visible when signed in):
```tsx
<Link href="/profile" className="flex items-center gap-1.5 text-gray-600 hover:text-orange-600 font-medium transition-colors text-sm">
  <User className="w-4 h-4" />
  Profile
</Link>
```

Place it after "My Bookings" and before "Admin".

---

## Task 6: Survey Prompt at First Trip Creation

**File: `src/app/trips/create/page.tsx`**

When user visits trip creation page:
1. Check `hasCompletedSurvey` query
2. If not completed → show a banner/modal: "Complete your traveler profile to find trip buddies!"
3. Banner links to `/profile`
4. Allow proceeding to trip creation regardless (non-blocking)

Implementation: Add the check in the create-trip page using `useQuery(api.travelProfiles.hasCompletedSurvey)`.

---

## Dependencies & Ordering

```
Task 1 (Schema) → Task 2 (Convex functions) → Task 3 (Safety functions)
                                                    ↓
Task 4 (Profile page) ←──────────────────────────────┘
    ↓
Task 5 (Navbar) → Task 6 (Survey prompt)
```

Tasks 1-3 are backend-only. Tasks 4-6 are frontend-only (dependent on Tasks 1-3 being deployed).

---

## Files to Create

| # | File | Type |
|---|------|------|
| 1 | `convex/schema.ts` | Modify (add tables) |
| 2 | `convex/travelProfiles.ts` | New |
| 3 | `convex/safety.ts` | New |
| 4 | `src/app/profile/page.tsx` | New |
| 5 | `src/components/ProfilePhotoUpload.tsx` | New |
| 6 | `src/components/Navbar.tsx` | Modify (add link) |
| 7 | `src/app/trips/create/page.tsx` | Modify (add survey check) |
