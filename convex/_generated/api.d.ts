/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as bookings from "../bookings.js";
import type * as chats from "../chats.js";
import type * as groups from "../groups.js";
import type * as helpers from "../helpers.js";
import type * as http from "../http.js";
import type * as matching from "../matching.js";
import type * as notifications from "../notifications.js";
import type * as payments from "../payments.js";
import type * as paymentsInternal from "../paymentsInternal.js";
import type * as safety from "../safety.js";
import type * as seed from "../seed.js";
import type * as travelProfiles from "../travelProfiles.js";
import type * as trips from "../trips.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  bookings: typeof bookings;
  chats: typeof chats;
  groups: typeof groups;
  helpers: typeof helpers;
  http: typeof http;
  matching: typeof matching;
  notifications: typeof notifications;
  payments: typeof payments;
  paymentsInternal: typeof paymentsInternal;
  safety: typeof safety;
  seed: typeof seed;
  travelProfiles: typeof travelProfiles;
  trips: typeof trips;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
