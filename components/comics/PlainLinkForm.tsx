"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { useSavePlainLink } from "@/hooks/comics/useReadingLinks";
import { plainLinkSchema } from "@/lib/reading-links";

interface Props {
  comicId: string;
  /** The url as it is saved now. */
  link: string;
  onSuccess: () => void;
  onCancel: () => void;
}

/** Edits one of the plain urls older comics keep, which have no translator or colour. */
const PlainLinkForm = ({ comicId, link, onSuccess, onCancel }: Props) => {
  const { mutate: save, isPending } = useSavePlainLink(comicId);
  const [url, setUrl] = useState(link);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = plainLinkSchema.safeParse({ link, url });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    save(parsed.data, {
      onSuccess: () => {
        toast.success("Reading link updated");
        onSuccess();
      },
      onError: (error) => toast.error(error.message),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Input
        name="url"
        label="Reading link URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://..."
        type="url"
        required
      />
      <div className="flex gap-4 pt-2">
        <Button type="button" onClick={onCancel} variant="secondary" className="flex-1">
          Cancel
        </Button>
        <Button type="submit" disabled={!url.trim()} isLoading={isPending} className="flex-1">
          Save changes
        </Button>
      </div>
    </form>
  );
};

export default PlainLinkForm;
