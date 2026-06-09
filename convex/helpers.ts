import { MutationCtx } from "./_generated/server";

export async function getCurrentUser(ctx: MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  const clerkId = identity?.subject ?? "dev-user-id";

  let user = await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
    .first();

  if (!user) {
    const id = await ctx.db.insert("users", {
      name: "Dev User",
      email: "dev@triprival.local",
      clerkId,
      role: "traveler",
    });
    return (await ctx.db.get(id))!;
  }

  return user;
}
