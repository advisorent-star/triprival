export type BookingStatus = 
  | "pending"
  | "deposit_paid"
  | "fully_paid"
  | "waitlisted"
  | "refund_init"
  | "cancelled"
  | "completed";

export type TripStatus = "draft" | "open" | "closed" | "completed" | "cancelled";
export type PaymentStatus = "created" | "captured" | "failed" | "refunded";

export const STATUS_CONFIG: Record<BookingStatus, { label: string; color: string; bg: string }> = {
  pending: { label: "Pending", color: "text-yellow-700", bg: "bg-yellow-100 border-yellow-300" },
  deposit_paid: { label: "Deposit Paid", color: "text-blue-700", bg: "bg-blue-100 border-blue-300" },
  fully_paid: { label: "Confirmed", color: "text-green-700", bg: "bg-green-100 border-green-300" },
  waitlisted: { label: "Waitlisted", color: "text-orange-700", bg: "bg-orange-100 border-orange-300" },
  refund_init: { label: "Refund Initiated", color: "text-purple-700", bg: "bg-purple-100 border-purple-300" },
  cancelled: { label: "Cancelled", color: "text-red-700", bg: "bg-red-100 border-red-300" },
  completed: { label: "Completed", color: "text-emerald-700", bg: "bg-emerald-100 border-emerald-300" },
};

export const PAYMENT_STATUS_CONFIG: Record<PaymentStatus, { label: string; color: string }> = {
  created: { label: "Created", color: "text-yellow-600" },
  captured: { label: "Captured", color: "text-green-600" },
  failed: { label: "Failed", color: "text-red-600" },
  refunded: { label: "Refunded", color: "text-purple-600" },
};