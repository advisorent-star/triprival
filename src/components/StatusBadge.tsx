"use client";

import { BookingStatus, STATUS_CONFIG } from "@/lib/constants";

export function StatusBadge({ status }: { status: BookingStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.color} ${config.bg}`}
    >
      {config.label}
    </span>
  );
}