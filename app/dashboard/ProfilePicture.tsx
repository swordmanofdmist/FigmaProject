import { useRef, useState, type ChangeEvent } from "react";
import type { Profile } from "../lib/workspace";
import { Avatar, errorMessage, type Mutate } from "./components";

export default function ProfilePicture({ profile, busy, onMutate }: { profile: Profile; busy: boolean; onMutate: Mutate }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  async function choosePicture(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP picture.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose a picture smaller than 5 MB.");
      return;
    }
    setUploading(true);
    try {
      await onMutate(`users/${profile.id}/picture`, "PUT", file, "Profile picture updated.");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setUploading(false);
    }
  }
  return <section className="workspace-panel profile-picture" aria-label="Profile picture">
    <Avatar person={profile} />
    <div>
      <button type="button" className="workspace-primary" disabled={busy || uploading} onClick={() => input.current?.click()}>{uploading ? "Saving picture…" : "Change picture"}</button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile picture" hidden onChange={choosePicture} disabled={busy || uploading} />
      <p>Choose a picture from your computer. Saves automatically.</p>
      <small>JPG, PNG or WebP · Up to 5 MB</small>
      {error && <p className="workspace-error" role="alert">{error}</p>}
    </div>
  </section>;
}
