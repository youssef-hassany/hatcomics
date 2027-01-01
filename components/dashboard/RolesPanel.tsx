"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { LoadingRows, Note, PersonRow } from "@/components/dashboard/PersonRow";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Input } from "@/components/ui/Input";
import { ComicSelect, FormMessage, HalftoneSection, display } from "@/components/ui/comic";
import { useDebounce } from "@/hooks/common/useDebounce";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import {
  useChangeRole,
  useGetUsersWithRole,
  useSearchManagedUsers,
  type ManagedUser,
} from "@/hooks/user/useManagedUsers";
import { ROLES, rolesManagedBy } from "@/lib/roles";
import type { Role } from "@/types/User";

const heading = `${display.className} text-3xl tracking-wide`;

/** Dashboard tab: find someone and change their role, and see who has one. */
const RolesPanel = () => {
  const { data: me } = useGetLoggedInUser();
  const managed = rolesManagedBy(me?.role);
  const staff = useGetUsersWithRole();

  const [query, setQuery] = useState("");
  const search = useDebounce(query.trim(), 300);
  const people = useSearchManagedUsers(search);

  const { mutate: change, isPending: isSaving } = useChangeRole();
  // The picked change, while the confirm dialog is open.
  const [changing, setChanging] = useState<{ person: ManagedUser; role: Role } | null>(null);

  const handleChange = () => {
    if (!changing) return;
    const { person, role } = changing;
    change(
      { userId: person.id, role },
      {
        onSuccess: () => toast.success(`@${person.username} is now: ${ROLES[role].label}`),
        onError: (error) => toast.error(error.message),
        onSettled: () => setChanging(null),
      },
    );
  };

  const row = (person: ManagedUser) => {
    const canChange = managed.includes(person.role);
    return (
      <PersonRow
        key={person.id}
        person={person}
        note={person.isBanned ? "Banned" : undefined}
        wideAction={canChange}
      >
        {canChange ? (
          // Shows the saved role until the change is confirmed
          <ComicSelect
            aria-label={`Role of @${person.username}`}
            value={person.role}
            disabled={isSaving}
            onChange={(e) => setChanging({ person, role: e.target.value as Role })}
          >
            {managed.map((role) => (
              <option key={role} value={role}>
                {ROLES[role].label}
              </option>
            ))}
          </ComicSelect>
        ) : (
          <span className="font-semibold text-zinc-400">{ROLES[person.role].label}</span>
        )}
      </PersonRow>
    );
  };

  return (
    <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
      <section aria-labelledby="role-heading">
        <h2 id="role-heading" className={heading}>
          Change a role
        </h2>
        <dl className="mb-6 mt-3 space-y-1 text-base font-medium text-zinc-300">
          {managed.map((role) => (
            <div key={role}>
              <dt className="inline font-bold text-zinc-100">{ROLES[role].label}:</dt>{" "}
              <dd className="inline">{ROLES[role].can}</dd>
            </div>
          ))}
        </dl>
        {me?.role === "admin" && (
          <p className="mb-6 text-base font-medium text-zinc-400">Only the owner can make or remove admins.</p>
        )}
        <Input
          type="search"
          aria-label="Search people by name or username"
          placeholder="Search by name or @username"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
        {search && (
          <div aria-live="polite" className="mt-8">
            {people.isPending ? (
              <LoadingRows />
            ) : people.isError ? (
              <FormMessage tone="error">Couldn&apos;t search. Try again.</FormMessage>
            ) : people.data.length === 0 ? (
              <Note>
                No one matches &ldquo;{search}&rdquo;. Check the spelling, or try part of the name.
              </Note>
            ) : (
              <ul className="space-y-4">{people.data.map(row)}</ul>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="staff-heading" className="mt-14">
        <h2 id="staff-heading" className={`${heading} mb-4`}>
          People with a role
        </h2>
        {staff.isPending ? (
          <LoadingRows />
        ) : staff.isError ? (
          <FormMessage tone="error">Couldn&apos;t load this list. Refresh the page to try again.</FormMessage>
        ) : staff.data.length === 0 ? (
          <Note>No one has a role yet.</Note>
        ) : (
          <ul className="space-y-4">{staff.data.map(row)}</ul>
        )}
      </section>

      <ConfirmModal
        isOpen={changing !== null}
        onClose={() => !isSaving && setChanging(null)}
        onConfirm={handleChange}
        title={`Change @${changing?.person.username}'s role?`}
        description={
          changing && (
            <>
              <p>
                From {ROLES[changing.person.role].label} to <strong>{ROLES[changing.role].label}</strong>.
              </p>
              <p className="mt-3">What they can do: {ROLES[changing.role].can}</p>
            </>
          )
        }
        confirmLabel="Change role"
        pendingLabel="Changing…"
        isPending={isSaving}
        tone="primary"
      />
    </HalftoneSection>
  );
};

export default RolesPanel;
