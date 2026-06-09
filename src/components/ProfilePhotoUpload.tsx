"use client";

import { useState, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Camera, X, Loader2 } from "lucide-react";

interface ProfilePhotoUploadProps {
  currentPhotoId?: string;
  onPhotoChange: (storageId: string | undefined) => void;
}

export function ProfilePhotoUpload({ currentPhotoId, onPhotoChange }: ProfilePhotoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const generateUploadUrl = useMutation(api.travelProfiles.generateUploadUrl);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Photo must be under 5MB.");
      return;
    }

    setUploading(true);
    try {
      const url = await generateUploadUrl();
      const result = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await result.json();
      onPhotoChange(storageId);
      setPreviewUrl(URL.createObjectURL(file));
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Failed to upload photo. Try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = () => {
    onPhotoChange(undefined);
    setPreviewUrl(null);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        {previewUrl || currentPhotoId ? (
          <div className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-orange-200 shadow-md">
            {previewUrl ? (
              <img src={previewUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center text-gray-400 text-sm text-center px-2">
                Photo saved
              </div>
            )}
            <button
              onClick={handleRemove}
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors shadow"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="w-28 h-28 rounded-full border-2 border-dashed border-gray-300 hover:border-orange-400 hover:bg-orange-50 flex items-center justify-center transition-all"
          >
            {uploading ? (
              <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />
            ) : (
              <Camera className="w-7 h-7 text-gray-400" />
            )}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!previewUrl && !currentPhotoId && (
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="text-sm text-orange-500 hover:text-orange-600 font-medium transition-colors"
        >
          {uploading ? "Uploading..." : "Upload photo"}
        </button>
      )}
    </div>
  );
}
