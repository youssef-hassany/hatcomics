"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
  ComicInput,
  ComicTextarea,
  FormMessage,
  HalftoneSection,
  Skeleton,
  display,
} from "@/components/ui/comic";
import { useGetAnnouncements, useSendAnnouncement } from "@/hooks/announcements/useAnnouncements";
import {
  ANNOUNCEMENT_CONTENT_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  announcementSchema,
  type AnnouncementInput,
} from "@/lib/announcements";
import { getTimeAgo } from "@/lib/date";

const EMPTY: AnnouncementInput = { title: "", content: "", url: "" };
type Errors = Partial<Record<keyof AnnouncementInput, string>>;

/** Dashboard tab: send a notification to everyone, and see what was sent before. */
const AnnouncementsPanel = () => {
  const { data, isPending, isError } = useGetAnnouncements();
  const { mutate: send, isPending: isSending } = useSendAnnouncement();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  // The checked message, while the confirm dialog is open.
  const [confirming, setConfirming] = useState<AnnouncementInput | null>(null);

  const setField =
    (field: keyof AnnouncementInput) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = announcementSchema.safeParse(form);
    if (parsed.success) {
      setErrors({});
      setConfirming(parsed.data);
      return;
    }
    const next: Errors = {};
    for (const { path, message } of parsed.error.issues) {
      next[path[0] as keyof AnnouncementInput] ??= message;
    }
    setErrors(next);
  };

  const handleSend = () => {
    if (!confirming) return;
    send(confirming, {
      onSuccess: () => {
        toast.success("Notification sent");
        setForm(EMPTY);
      },
      onError: (error) => toast.error(error.message),
      onSettled: () => setConfirming(null),
    });
  };

  const people = data && `${data.pushUsers.toLocaleString()} ${data.pushUsers === 1 ? "person" : "people"}`;

  return (
    <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
      <div className="grid gap-14 lg:grid-cols-2">
        <section aria-labelledby="notify-heading">
          <h2 id="notify-heading" className={`${display.className} text-3xl tracking-wide`}>
            Notify everyone
          </h2>
          <p className="mb-6 mt-1 text-base font-medium text-zinc-300">
            Goes to every user&apos;s notifications page
            {data?.pushEnabled && `, and as a push to the ${people} with push turned on`}.
          </p>
          {data && !data.pushEnabled && (
            <FormMessage tone="error">
              Push isn&apos;t set up on this server, so this will only show on the notifications page.
            </FormMessage>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
            <ComicInput
              label="Title"
              name="title"
              value={form.title}
              onChange={setField("title")}
              maxLength={ANNOUNCEMENT_TITLE_MAX}
              required
              dir="auto"
              placeholder="Comic thoughts are open"
              error={errors.title}
            />
            <ComicTextarea
              label="Message"
              name="content"
              rows={3}
              value={form.content}
              onChange={setField("content")}
              maxLength={ANNOUNCEMENT_CONTENT_MAX}
              required
              dir="auto"
              placeholder="Share what you think of a comic as you read it."
              hint={`${form.content.length}/${ANNOUNCEMENT_CONTENT_MAX}`}
              error={errors.content}
            />
            <ComicInput
              label="Page to open"
              name="url"
              value={form.url}
              onChange={setField("url")}
              required
              placeholder="/comic-thoughts"
              hint="The HatComics page people land on when they tap it."
              error={errors.url}
            />
            <Button type="submit" size="md">
              <Megaphone className="h-5 w-5" aria-hidden="true" />
              Review and send
            </Button>
          </form>
        </section>

        <section aria-labelledby="sent-heading">
          <h2 id="sent-heading" className={`${display.className} mb-6 text-3xl tracking-wide`}>
            Sent before
          </h2>
          {isPending ? (
            <div className="space-y-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : isError ? (
            <FormMessage tone="error">
              Couldn&apos;t load sent notifications. Refresh the page to try again.
            </FormMessage>
          ) : data.sent.length === 0 ? (
            <p className="border-2 border-dashed border-zinc-700 p-5 text-base font-medium text-zinc-400">
              Nothing sent in the last 30 days.
            </p>
          ) : (
            <ul className="space-y-4">
              {data.sent.map((item) => (
                <li key={item.id} className="border-[3px] border-zinc-700 bg-zinc-900 p-4">
                  <p dir="auto" className="break-words font-bold text-zinc-100">
                    {item.title}
                  </p>
                  <p dir="auto" className="mt-1 break-words text-base text-zinc-300">
                    {item.content}
                  </p>
                  <p className="mt-2 flex flex-wrap gap-x-3 text-sm text-zinc-500">
                    <Link
                      href={item.url}
                      className="max-w-full truncate font-semibold text-orange-500 underline underline-offset-2 hover:text-yellow-300"
                    >
                      {item.url}
                    </Link>
                    {getTimeAgo(item.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={confirming !== null}
        onClose={() => setConfirming(null)}
        onConfirm={handleSend}
        title="Send to everyone?"
        description={
          confirming && (
            <div className="space-y-4">
              <div className="border-[3px] border-zinc-600 p-4">
                <p dir="auto" className="break-words font-bold text-zinc-100">
                  {confirming.title}
                </p>
                <p dir="auto" className="mt-1 break-words text-base">
                  {confirming.content}
                </p>
                <p className="mt-2 break-all text-sm text-orange-500">{confirming.url}</p>
              </div>
              <p>Every user gets this right away. You can&apos;t take it back.</p>
            </div>
          )
        }
        confirmLabel="Send now"
        pendingLabel="Sending…"
        isPending={isSending}
        tone="primary"
      />
    </HalftoneSection>
  );
};

export default AnnouncementsPanel;
