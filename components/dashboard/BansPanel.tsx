"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { LoadingRows, Note, PersonRow } from "@/components/dashboard/PersonRow";
import { Button } from "@/components/ui/button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Input } from "@/components/ui/Input";
import { FormMessage, HalftoneSection, display } from "@/components/ui/comic";
import { BAN_EFFECTS } from "@/components/user/BanUserModal";
import { UNBAN_EFFECTS } from "@/components/user/UnBanUserModal";
import { useDebounce } from "@/hooks/common/useDebounce";
import { useBanUser } from "@/hooks/user/useBanUser";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { useGetBannedUsers, useSearchManagedUsers, type ManagedUser } from "@/hooks/user/useManagedUsers";
import { useUnBanUser } from "@/hooks/user/useUnBanUser";
import { ROLES } from "@/lib/roles";

const heading = `${display.className} text-3xl tracking-wide`;

const roleNote = ({ role }: ManagedUser) => (role === "user" ? undefined : ROLES[role].label);

/** Dashboard tab: find someone and ban them, see who is banned and let them back in. */
const BansPanel = () => {
  const { data: me } = useGetLoggedInUser();
  const banned = useGetBannedUsers();

  const [query, setQuery] = useState("");
  const search = useDebounce(query.trim(), 300);
  const people = useSearchManagedUsers(search);

  const { mutate: ban, isPending: isBanning } = useBanUser();
  const { mutate: unban, isPending: isUnbanning } = useUnBanUser();
  const isSaving = isBanning || isUnbanning;
  // Who is about to be banned or unbanned, while that confirm dialog is open.
  const [banning, setBanning] = useState<ManagedUser | null>(null);
  const [unbanning, setUnbanning] = useState<ManagedUser | null>(null);

  const handleBan = () => {
    if (!banning) return;
    ban(banning.id, {
      onSuccess: () => toast.success(`@${banning.username} is banned`),
      onError: (error) => toast.error(error.message),
      onSettled: () => setBanning(null),
    });
  };

  const handleUnban = () => {
    if (!unbanning) return;
    unban(unbanning.id, {
      onSuccess: () => toast.success(`@${unbanning.username} can use HatComics again`),
      onError: (error) => toast.error(error.message),
      onSettled: () => setUnbanning(null),
    });
  };

  const unbanButton = (person: ManagedUser) => (
    <Button
      type="button"
      variant="secondary"
      aria-label={`Unban @${person.username}`}
      disabled={isSaving}
      onClick={() => setUnbanning(person)}
    >
      Unban
    </Button>
  );

  const searchAction = (person: ManagedUser) => {
    if (person.isBanned) return unbanButton(person);
    if (person.id === me?.id) return <span className="font-semibold text-zinc-400">You</span>;
    if (person.role === "owner") return <span className="font-semibold text-zinc-400">Can&apos;t be banned</span>;
    if (person.role === "admin" && me?.role !== "owner") {
      return <span className="font-semibold text-zinc-400">Owner only</span>;
    }
    return (
      <Button
        type="button"
        variant="danger"
        aria-label={`Ban @${person.username}`}
        disabled={isSaving}
        onClick={() => setBanning(person)}
      >
        Ban
      </Button>
    );
  };

  return (
    <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
      <section aria-labelledby="ban-heading">
        <h2 id="ban-heading" className={`${heading} mb-4`}>
          Ban someone
        </h2>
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
              <ul className="space-y-4">
                {people.data.map((person) => (
                  <PersonRow key={person.id} person={person} note={roleNote(person)}>
                    {searchAction(person)}
                  </PersonRow>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="banned-heading" className="mt-14">
        <h2 id="banned-heading" className={`${heading} mb-4`}>
          Banned accounts{banned.data && banned.data.length > 0 && ` (${banned.data.length})`}
        </h2>
        {banned.isPending ? (
          <LoadingRows />
        ) : banned.isError ? (
          <FormMessage tone="error">
            Couldn&apos;t load banned accounts. Refresh the page to try again.
          </FormMessage>
        ) : banned.data.length === 0 ? (
          <Note>No one is banned.</Note>
        ) : (
          <ul className="space-y-4">
            {banned.data.map((person) => (
              <PersonRow key={person.id} person={person} note={roleNote(person)}>
                {unbanButton(person)}
              </PersonRow>
            ))}
          </ul>
        )}
      </section>

      <ConfirmModal
        isOpen={banning !== null}
        onClose={() => !isBanning && setBanning(null)}
        onConfirm={handleBan}
        title={`Ban @${banning?.username}?`}
        description={BAN_EFFECTS}
        confirmLabel="Ban user"
        pendingLabel="Banning…"
        isPending={isBanning}
      />
      <ConfirmModal
        isOpen={unbanning !== null}
        onClose={() => !isUnbanning && setUnbanning(null)}
        onConfirm={handleUnban}
        title={`Unban @${unbanning?.username}?`}
        description={UNBAN_EFFECTS}
        confirmLabel="Unban"
        pendingLabel="Unbanning…"
        isPending={isUnbanning}
        tone="primary"
      />
    </HalftoneSection>
  );
};

export default BansPanel;
