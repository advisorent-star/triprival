"use client";

import { Button } from "@/components/ui/button";
import { Share2, MessageCircle, Copy, Check } from "lucide-react";
import { useState } from "react";

interface ShareButtonProps {
  url: string;
  text: string;
  variant?: "default" | "outline";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  showLabel?: boolean;
}

export function ShareButton({ url, text, variant = "outline", size = "sm", className = "", showLabel = true }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const shareWhatsApp = () => {
    const encoded = encodeURIComponent(`${text} ${url}`);
    window.open(`https://wa.me/?text=${encoded}`, "_blank");
  };

  const copyLink = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "TripRival", text, url });
      } catch {}
    } else {
      copyLink();
    }
  };

  return (
    <div className="flex gap-2">
      <Button variant={variant as any} size={size as any} onClick={shareWhatsApp} className={`gap-1.5 text-green-600 border-green-200 hover:bg-green-50 rounded-lg ${className}`}>
        <MessageCircle className="w-4 h-4" />
        {showLabel && "WhatsApp"}
      </Button>
      <Button variant={variant as any} size={size as any} onClick={nativeShare} className={`gap-1.5 rounded-lg ${className}`}>
        {copied ? (
          <>
            <Check className="w-4 h-4" />
            {showLabel && "Copied!"}
          </>
        ) : (
          <>
            <Share2 className="w-4 h-4" />
            {showLabel && "Share"}
          </>
        )}
      </Button>
    </div>
  );
}