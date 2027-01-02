"use client";

import React, { useState } from "react";
import { EyeOff, Trash2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { LoadingRows } from "@/components/dashboard/PersonRow";
import Avatar from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import IconButton from "@/components/ui/IconButton";
import { EmptyState, FormMessage, StarRating } from "@/components/ui/comic";
import { useLoadMore } from "@/hooks/common/useLoadMore";
import { useDeleteMessage, useInbox, type Inbox } from "@/hooks/feedback/useFeedback";
import { getTimeAgo } from "@/lib/date";
import type { InboxMessage } from "@/lib/feedback";

const Message = ({ message, onDelete }: { message: InboxMessage; onDelete: () => void }) => {
  const { user, rating, content, createdAt } = message;
  return (
    <li className="flex items-start gap-3 border-[3px] border-zinc-700 bg-zinc-900 p-4 sm:gap-4">
      {user ? (
        <Avatar username={user.username} url={user.photo} width={48} height={48} className="h-12 w-12" />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-black bg-zinc-700 text-zinc-200">
          <EyeOff className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p dir="auto" className="truncate font-bold text-zinc-100">
          {user ? user.fullname : "Anonymous"}
        </p>
        <p className="truncate text-sm font-medium text-zinc-400">
          {user && `@${user.username} · `}
          {getTimeAgo(createdAt)}
        </p>
        {!!rating && <StarRating value={rating} size={20} className="mt-2" />}
        {content && (
          <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-base text-zinc-200">
            {content}
          </p>
        )}
      </div>
      <IconButton label="Delete" onClick={onDelete} className="text-red-400 hover:text-red-300">
        <Trash2 className="h-5 w-5" />
      </IconButton>
    </li>
  );
};

interface Props {
  inbox: Inbox;
  /** What one of them is called, e.g. "suggestion". */
  noun: string;
  Icon: LucideIcon;
  emptyTitle: string;
  emptyText: string;
}

/** What people sent, newest first, loading more on scroll. Each one can be deleted. */
const InboxList = ({ inbox, noun, Icon, emptyTitle, emptyText }: Props) => {
  const { data, isPending, isError, isFetching, hasNextPage, fetchNextPage, refetch } = useInbox(inbox);
  const { mutate: remove, isPending: isDeleting } = useDeleteMessage(inbox);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { endRef } = useLoadMore({
    canLoad: hasNextPage && !isFetching && !isError,
    load: fetchNextPage,
    margin: "600px",
  });

  const messages = data?.pages.flatMap((page) => page.items) ?? [];

  const handleDelete = () => {
    if (!deleting) return;
    remove(deleting, {
      onSuccess: () => toast.success("Deleted"),
      onError: (error) => toast.error(error.message),
      onSettled: () => setDeleting(null),
    });
  };

  if (isPending) return <LoadingRows />;
  if (!isError && messages.length === 0) {
    return <EmptyState icon={<Icon />} title={emptyTitle} description={emptyText} />;
  }

  return (
    <>
      <ul className="space-y-4">
        {messages.map((message) => (
          <Message key={message.id} message={message} onDelete={() => setDeleting(message.id)} />
        ))}
      </ul>

      <div ref={endRef} className="pt-4">
        {isError && !isFetching ? (
          <div className="flex flex-wrap items-center gap-4">
            <FormMessage tone="error">Couldn&apos;t load {messages.length ? "more" : "them"}.</FormMessage>
            <Button
              type="button"
              variant="secondary"
              onClick={() => (messages.length ? fetchNextPage() : refetch())}
            >
              Try again
            </Button>
          </div>
        ) : (
          hasNextPage && <LoadingRows />
        )}
      </div>

      <ConfirmModal
        isOpen={deleting !== null}
        onClose={() => !isDeleting && setDeleting(null)}
        onConfirm={handleDelete}
        title={`Delete this ${noun}?`}
        description="It will be gone for everyone on the team, for good."
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        isPending={isDeleting}
      />
    </>
  );
};

export default InboxList;
