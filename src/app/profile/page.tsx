"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { AVATAR_PLACEHOLDER } from "@/lib/placeholder";
import { useAuth, type AuthUser } from "@/context/auth-context";
import { RoleGuard } from "@/components/auth/role-guard";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setPhone(user.phone ?? "");
    setBio(user.bio ?? "");
    setAvatarUrl(user.avatarUrl ?? "");
  }, [user]);

  const handleImgBB = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const key = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!file || !key) {
      toast.error("Missing image file or ImgBB API key.");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, { method: "POST", body: fd });
      const data = await res.json();
      if (!data.success) throw new Error("Upload failed");
      setAvatarUrl(data.data.url);
      toast.success("Avatar uploaded");
    } catch {
      toast.error("Avatar upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch<{ user: AuthUser }>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name, phone, bio, avatarUrl }),
      });
      await refreshUser();
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  return (
    <RoleGuard allowedRoles={["USER", "OPERATOR", "ADMIN"]}>
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-2xl font-bold mb-6">Profile Settings</h1>
        <form onSubmit={handleSave} className="rounded-2xl border p-6 space-y-4">
          <div className="flex items-center gap-4">
            <img src={avatarUrl || AVATAR_PLACEHOLDER} alt={name} className="h-16 w-16 rounded-full object-cover bg-muted" />
            <label className="cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium hover:bg-muted">
              {uploading ? "Uploading..." : "Upload Avatar (ImgBB)"}
              <input type="file" accept="image/*" onChange={handleImgBB} className="hidden" />
            </label>
          </div>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="w-full rounded-lg border px-3.5 py-2.5 text-sm" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone Number" className="w-full rounded-lg border px-3.5 py-2.5 text-sm" />
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio" className="w-full rounded-lg border p-3.5 text-sm" />
          <button className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white">Save Changes</button>
        </form>
      </div>
    </RoleGuard>
  );
}