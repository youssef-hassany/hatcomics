import React from "react";
import Link from "next/link";
import { Modal } from "../ui/modal";
import Avatar from "../ui/avatar";
import { Skeleton, FormMessage } from "@/components/ui/comic";
import { useLoadMore } from "@/hooks/common/useLoadMore";
import { User } from "@/types/User";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  users?: Pick<User, "id" | "username" | "fullname" | "photo" | "points" | "badges">[];
  isLoading: boolean;
  error: unknown;
  /** e.g. "Couldn't load followers." */
  errorText: string;
  /** e.g. "No followers yet." */
  emptyText: string;
  /** For lists that come in pages: the next one loads near the end of the list. */
  more?: { available: boolean; isLoading: boolean; failed: boolean; load: () => unknown };
}

const LoadingUsers = () => (
  <ul className="space-y-3" aria-label="Loading">
    {[1, 2, 3].map((i) => (
      <li key={i} className="flex items-center gap-3 p-2">
        <Skeleton className="h-11 w-11 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </li>
    ))}
  </ul>
);

/** Modal listing users (followers / following), each linking to their profile. */
const UserListModal = ({
  isOpen,
  onClose,
  title,
  users,
  isLoading,
  error,
  errorText,
  emptyText,
  more,
}: Props) => {
  const { endRef, scrollRef } = useLoadMore({
    canLoad: isOpen && !!more?.available && !more.isLoading && !more.failed,
    load: () => more?.load(),
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div ref={scrollRef} className="-mx-1 max-h-[60vh] overflow-y-auto px-1 pb-1 scrollbar-orange">
        {isLoading && <LoadingUsers />}

        {!!error && !more?.failed && <FormMessage tone="error">{errorText} Close this and try again.</FormMessage>}

        {users && users.length === 0 && (
          <p className="border-2 border-dashed border-zinc-700 p-6 text-center text-base text-zinc-400">
            {emptyText}
          </p>
        )}

        {users && users.length > 0 && (
          <ul className="space-y-2">
            {users.map((user) => (
              <li key={user.id}>
                <Link
                  onClick={onClose}
                  href={`/profile/${user.username}`}
                  className="flex items-center gap-3 border-2 border-transparent p-2 transition-colors hover:border-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
                >
                  <Avatar
                    url={user.photo || "/placeholder-avatar.png"}
                    username={user.username}
                    badges={user.badges}
                    className="h-11 w-11"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-zinc-100">
                      {user.fullname || user.username}
                    </p>
                    <p className="truncate text-sm text-zinc-400">@{user.username}</p>
                  </div>
                  {!!user.points && (
                    <span className="shrink-0 text-sm font-bold text-yellow-300">
                      {user.points.toLocaleString()} pts
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {more?.available && (
          <div ref={endRef} className="pt-2">
            {more.failed ? (
              <FormMessage tone="error">
                Couldn&apos;t load more.{" "}
                <button
                  type="button"
                  onClick={() => more.load()}
                  className="cursor-pointer font-bold underline underline-offset-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
                >
                  Try again
                </button>
              </FormMessage>
            ) : (
              <LoadingUsers />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default UserListModal;
