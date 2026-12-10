"use client";

import React, { useState } from "react";
import { Mail } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/comic";

export const PRIVACY_EMAIL = "hatcomicsorg@gmail.com";

/**
 * There is no deletion API, so the request goes out as a pre-filled email
 * from the visitor's own mail app.
 */
const DataDeletionForm = () => {
  const [email, setEmail] = useState("");
  const [facebookId, setFacebookId] = useState("");
  const [reason, setReason] = useState("");
  const [opened, setOpened] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = [
      "Please delete my HatComics data.",
      `Account email: ${email}`,
      facebookId ? `Facebook user ID: ${facebookId}` : "",
      reason ? `Reason: ${reason}` : "",
    ]
      .filter((line) => line !== "")
      .join("\n")
      .replace("\n", "\n\n");
    window.location.href = `mailto:${PRIVACY_EMAIL}?subject=${encodeURIComponent(
      "Data deletion request"
    )}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          id="email"
          type="email"
          label="Account email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          helperText="The email you signed up with."
          required
        />
        <Input
          id="facebook-id"
          label="Facebook user ID (optional)"
          value={facebookId}
          onChange={(e) => setFacebookId(e.target.value)}
          placeholder="Only if you signed in with Facebook"
        />
      </div>
      <Textarea
        id="reason"
        label="Reason (optional)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Tell us why you're leaving, if you like."
        minRows={3}
      />
      <Button type="submit" shadow="light">
        <Mail className="h-5 w-5" aria-hidden="true" />
        Email my request
      </Button>
      <p className="text-sm text-zinc-400">
        This opens your email app with the request filled in. Send it from there.
      </p>
      {opened && (
        <FormMessage tone="info">
          Didn&apos;t open? Email {PRIVACY_EMAIL} with the subject &quot;Data deletion
          request&quot; and your account email.
        </FormMessage>
      )}
    </form>
  );
};

export default DataDeletionForm;
