"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";
import { Bell, Check, Loader2, CreditCard, Users, AlertCircle, Ticket, Mountain, MessageCircle } from "lucide-react";

const typeIcons: Record<string, React.ReactNode> = {
  booking_confirmed: <Check className="w-4 h-4 text-green-500" />,
  deposit_paid: <CreditCard className="w-4 h-4 text-blue-500" />,
  fully_paid: <Check className="w-4 h-4 text-green-500" />,
  payment_failed: <AlertCircle className="w-4 h-4 text-red-500" />,
  refund_processed: <CreditCard className="w-4 h-4 text-purple-500" />,
  waitlist_open: <Ticket className="w-4 h-4 text-orange-500" />,
  waitlist_accepted: <Ticket className="w-4 h-4 text-green-500" />,
  trip_reminder: <Mountain className="w-4 h-4 text-orange-500" />,
  match_request_received: <Users className="w-4 h-4 text-purple-500" />,
  match_request_accepted: <Check className="w-4 h-4 text-green-500" />,
  match_rejected: <AlertCircle className="w-4 h-4 text-red-500" />,
  new_message: <MessageCircle className="w-4 h-4 text-orange-500" />,
  group_invite: <Users className="w-4 h-4 text-blue-500" />,
  member_joined: <Users className="w-4 h-4 text-green-500" />,
};

export function NotificationBell({ userId }: { userId: any }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const data = useQuery(api.notifications.getMyNotifications, { userId });
  const markAsRead = useMutation(api.notifications.markAsRead);
  const markAllAsRead = useMutation(api.notifications.markAllAsRead);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleNotificationClick = async (notif: any) => {
    if (!notif.read) {
      await markAsRead({ notificationId: notif._id });
    }
    if (notif.link) {
      router.push(notif.link);
    }
    setOpen(false);
  };

  const handleMarkAllRead = async () => {
    await markAllAsRead({ userId });
  };

  const unreadCount = data?.unreadCount ?? 0;
  const notifications = data?.notifications ?? [];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 text-gray-500 hover:text-orange-600 transition-colors rounded-lg hover:bg-gray-100"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-xl z-50 max-h-96 flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-orange-600 hover:text-orange-700 font-medium"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1">
            {notifications === undefined && (
              <div className="flex items-center justify-center py-8 text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            )}

            {notifications && notifications.length === 0 && (
              <div className="text-center py-8">
                <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No notifications yet</p>
              </div>
            )}

            {notifications && notifications.length > 0 && (
              <div>
                {notifications.map((notif: any) => (
                  <button
                    key={notif._id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors flex items-start gap-3 ${
                      !notif.read ? "bg-orange-50/50" : ""
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {typeIcons[notif.type] ?? <Bell className="w-4 h-4 text-gray-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${notif.read ? "text-gray-600" : "text-gray-900 font-medium"}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notif.message}</p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {new Date(notif.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    {!notif.read && (
                      <div className="w-2 h-2 bg-orange-500 rounded-full shrink-0 mt-2" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
