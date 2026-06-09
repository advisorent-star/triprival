"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { useSyncUser } from "@/components/useSyncUser";
import { Navbar } from "@/components/Navbar";
import { useUser, SignInButton } from "@/components/safeClerk";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Send,
  Loader2,
  Phone,
  Globe,
  Check,
  ChevronDown,
} from "lucide-react";

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const { isSignedIn } = useUser();
  const dbUser = useSyncUser();
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [shareSent, setShareSent] = useState<string | null>(null);

  const chat = useQuery(api.chats.getChat, { chatId: chatId as any });
  const messages = useQuery(api.chats.getMessages, { chatId: chatId as any });

  const sendMessage = useMutation(api.chats.sendMessage);
  const markAsRead = useMutation(api.chats.markAsRead);
  const myProfile = useQuery(api.travelProfiles.getMyProfile, {});

  const otherUser =
    chat && dbUser
      ? chat.user1?._id.toString() === dbUser._id.toString()
        ? chat.user2
        : chat.user1
      : null;

  // Mark messages as read when chat opens
  useEffect(() => {
    if (chatId) {
      markAsRead({ chatId: chatId as any });
    }
  }, [chatId, markAsRead]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, autoScroll]);

  // Detect scroll position
  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const threshold = 100;
    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
    setAutoScroll(isNearBottom);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const content = input.trim();
    setInput("");
    setAutoScroll(true);
    try {
      await sendMessage({ chatId: chatId as any, content });
    } catch (e: any) {
      alert(e.message || "Failed to send.");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleShareContact = async (type: "phone" | "social") => {
    if (!myProfile?.profile || !dbUser) return;

    let content = "";

    if (type === "phone") {
      const phone = dbUser.phone;
      if (!phone) {
        alert("No phone number on your profile. Add one in settings.");
        return;
      }
      content = `📱 Shared my phone number: +91 ${phone.slice(0, 5)} ${phone.slice(5)}`;
    } else {
      const socialLinks = myProfile.profile.socialLinks ?? [];
      if (socialLinks.length === 0) {
        alert("No social links on your profile. Add them in your profile settings.");
        return;
      }
      content = `🔗 My social profiles:\n${socialLinks.map((s: any) => `${s.platform}: ${s.url}`).join("\n")}`;
    }

    setShowShareMenu(false);
    try {
      await sendMessage({ chatId: chatId as any, content });
      setShareSent(type);
      setTimeout(() => setShareSent(null), 2000);
    } catch (e: any) {
      alert(e.message || "Failed to share contact.");
    }
  };

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <SignInButton mode="modal">
            <Button size="lg">Sign In</Button>
          </SignInButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/tripmate")}
              className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-bold text-sm">
              {otherUser?.name?.charAt(0) ?? "?"}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{otherUser?.name ?? "Loading..."}</p>
              <p className="text-xs text-gray-400">Matched traveler</p>
            </div>
          </div>

          {/* Share contact button */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowShareMenu(!showShareMenu)}
              className="rounded-xl gap-1.5 text-xs"
            >
              {shareSent === "phone" || shareSent === "social" ? (
                <><Check className="w-3.5 h-3.5 text-green-500" /> Shared!</>
              ) : (
                <><Globe className="w-3.5 h-3.5" /> Share Contact</>
              )}
            </Button>

            {showShareMenu && (
              <div className="absolute right-0 top-10 w-56 bg-white rounded-xl border border-gray-200 shadow-lg p-2 z-50">
                <button
                  onClick={() => handleShareContact("phone")}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50 text-sm text-left transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <Phone className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Share Phone Number</p>
                    <p className="text-xs text-gray-400">Let them call or WhatsApp</p>
                  </div>
                </button>
                <button
                  onClick={() => handleShareContact("social")}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50 text-sm text-left transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <Globe className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Share Social Profiles</p>
                    <p className="text-xs text-gray-400">Instagram, LinkedIn</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 overflow-y-auto space-y-3"
      >
        {messages === undefined && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-5 h-5 text-orange-400 animate-spin" />
          </div>
        )}

        {messages && messages.length === 0 && (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Send className="w-8 h-8 text-orange-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No messages yet</h3>
            <p className="text-gray-500 text-sm max-w-sm mx-auto">
              Say hello! Introduce yourself and start planning your adventure together.
            </p>
          </div>
        )}

        {messages && messages.length > 0 && (
          <>
            {/* Date separator for first message */}
            {messages.length > 0 && (
              <div className="text-center">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-gray-100 text-xs text-gray-500 font-medium">
                  {new Date(messages[0].createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            )}

            {messages.map((msg: any) => {
              const isMine = dbUser && msg.senderId.toString() === dbUser._id.toString();
              return (
                <div
                  key={msg._id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[75%] ${
                      isMine
                        ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white"
                        : "bg-white border border-gray-200 text-gray-900"
                    } rounded-2xl px-4 py-2.5 shadow-sm`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                    <div
                      className={`flex items-center justify-end gap-1 mt-1 ${
                        isMine ? "text-white/70" : "text-gray-400"
                      }`}
                    >
                      <span className="text-[10px]">
                        {new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {isMine && (
                        <span>{msg.read ? <Check className="w-3 h-3 text-blue-300" /> : <Check className="w-3 h-3" />}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to bottom button */}
      {!autoScroll && messages && messages.length > 0 && (
        <button
          onClick={() => {
            setAutoScroll(true);
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center hover:bg-gray-50 transition-colors z-30"
        >
          <ChevronDown className="w-4 h-4 text-gray-500" />
        </button>
      )}

      {/* Input */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none resize-none min-h-[44px] max-h-[120px]"
                rows={1}
                style={{ height: "auto" }}
                onInput={(e) => {
                  const el = e.currentTarget;
                  el.style.height = "44px";
                  el.style.height = Math.min(el.scrollHeight, 120) + "px";
                }}
              />
            </div>
            <Button
              onClick={handleSend}
              disabled={!input.trim()}
              className="h-[44px] w-[44px] rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shrink-0 flex items-center justify-center p-0"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
