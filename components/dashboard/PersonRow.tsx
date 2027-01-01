import React from "react";
import Avatar from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/comic";
import type { ManagedUser } from "@/hooks/user/useManagedUsers";

/** Dashed box for an empty list or a hint. */
export const Note = ({ children }: { children: React.ReactNode }) => (
  <p className="border-2 border-dashed border-zinc-700 p-5 text-base font-medium text-zinc-400">{children}</p>
);

export const LoadingRows = () => (
  <div className="space-y-4">
    <Skeleton className="h-20" />
    <Skeleton className="h-20" />
  </div>
);

interface Props {
  person: ManagedUser;
  /** Shown after the username, e.g. their role. */
  note?: string;
  /** Put the action on its own line on phones, for ones too wide to sit beside the name. */
  wideAction?: boolean;
  /** What can be done with them, on the right. */
  children: React.ReactNode;
}

/** One person in a dashboard list. */
export const PersonRow = ({ person, note, wideAction = false, children }: Props) => (
  <li
    className={`flex items-center gap-4 border-[3px] border-zinc-700 bg-zinc-900 p-3 sm:p-4 ${
      wideAction ? "flex-wrap sm:flex-nowrap" : ""
    }`}
  >
    <Avatar
      username={person.username}
      url={person.photo}
      badges={person.badges}
      width={48}
      height={48}
      className="h-12 w-12"
    />
    <div className="min-w-0 flex-1">
      <p dir="auto" className="truncate font-bold text-zinc-100">
        {person.fullname}
      </p>
      <p className="truncate text-sm font-medium text-zinc-400">
        @{person.username}
        {note && ` · ${note}`}
      </p>
    </div>
    <div className={`shrink-0 ${wideAction ? "w-full sm:w-60" : ""}`}>{children}</div>
  </li>
);
