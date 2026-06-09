import { query } from "./_generated/server";

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    const trips = await ctx.db.query("trips").collect();
    const users = await ctx.db.query("users").collect();
    const bookings = await ctx.db.query("bookings").collect();
    const payments = await ctx.db.query("payments").collect();
    const groups = await ctx.db.query("groups").collect();
    const waitlist = await ctx.db.query("waitlist").collect();

    const totalRevenue = payments
      .filter((p) => p.status === "captured")
      .reduce((sum, p) => sum + p.amount, 0);

    const tripStatusCounts = {
      draft: trips.filter((t) => t.status === "draft").length,
      open: trips.filter((t) => t.status === "open").length,
      closed: trips.filter((t) => t.status === "closed").length,
      completed: trips.filter((t) => t.status === "completed").length,
      cancelled: trips.filter((t) => t.status === "cancelled").length,
    };

    const bookingStatusCounts = {
      pending: bookings.filter((b) => b.status === "pending").length,
      deposit_paid: bookings.filter((b) => b.status === "deposit_paid").length,
      fully_paid: bookings.filter((b) => b.status === "fully_paid").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
      completed: bookings.filter((b) => b.status === "completed").length,
    };

    return {
      totalTrips: trips.length,
      totalUsers: users.length,
      totalBookings: bookings.length,
      totalRevenue,
      totalPayments: payments.length,
      totalGroups: groups.length,
      totalWaitlist: waitlist.length,
      tripStatusCounts,
      bookingStatusCounts,
    };
  },
});

export const getAllTrips = query({
  args: {},
  handler: async (ctx) => {
    const trips = await ctx.db.query("trips").order("desc").collect();

    const tripsWithStats = await Promise.all(
      trips.map(async (trip) => {
        const bookings = await ctx.db
          .query("bookings")
          .withIndex("by_tripId", (q) => q.eq("tripId", trip._id))
          .collect();

        const confirmedBookings = bookings.filter(
          (b) => b.status === "deposit_paid" || b.status === "fully_paid" || b.status === "completed"
        );

        const totalRevenue = confirmedBookings.reduce(
          (sum, b) => sum + b.amountPaid,
          0
        );

        return {
          ...trip,
          totalBookings: bookings.length,
          confirmedBookings: confirmedBookings.length,
          totalRevenue,
        };
      })
    );

    return tripsWithStats;
  },
});

export const getAllBookings = query({
  args: {},
  handler: async (ctx) => {
    const bookings = await ctx.db.query("bookings").order("desc").collect();

    const enriched = await Promise.all(
      bookings.map(async (b) => {
        const trip = await ctx.db.get(b.tripId);
        const user = await ctx.db.get(b.userId);
        return {
          ...b,
          tripTitle: trip?.title ?? "Unknown Trip",
          tripDestination: trip?.destination ?? "",
          userName: user?.name ?? "Unknown User",
          userEmail: user?.email ?? "",
        };
      })
    );

    return enriched;
  },
});

export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();

    const enriched = await Promise.all(
      users.map(async (u) => {
        const bookings = await ctx.db
          .query("bookings")
          .withIndex("by_userId", (q) => q.eq("userId", u._id))
          .collect();

        return {
          ...u,
          totalBookings: bookings.length,
          totalSpent: bookings.reduce((sum, b) => sum + b.amountPaid, 0),
        };
      })
    );

    return enriched;
  },
});
