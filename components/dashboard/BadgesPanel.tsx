"use client";

import React, { useState } from "react";
import { Search, Undo2 } from "lucide-react";
import { toast } from "sonner";
import BadgeArt from "@/components/badges/BadgeArt";
import Avatar from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import IconButton from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { FormMessage, HalftoneSection, Skeleton, display } from "@/components/ui/comic";
import { useChangeBadge, useGetBadges, useSearchRecipients } from "@/hooks/badges/useManageBadges";
import { useDebounce } from "@/hooks/common/useDebounce";
import { isAvatarFrame } from "@/lib/avatar-frames";
import type { BadgeRecipient } from "@/types/badge-types";

const heading = `${display.className} text-3xl tracking-wide`;

/** Dashboard tab: pick a badge, find someone and give it to them. */
const BadgesPanel = () => {
  const { data: badges, isPending, isError } = useGetBadges();
  const [picked, setPicked] = useState<string | null>(null);
  const badge = badges?.find(({ name }) => name === picked) ?? badges?.[0];

  const [query, setQuery] = useState("");
  const search = useDebounce(query.trim(), 300);
  const people = useSearchRecipients(search);

  const { mutate: change, isPending: isSaving, variables } = useChangeBadge();
  // Who is about to lose the picked badge, while the confirm dialog is open.
  const [takingFrom, setTakingFrom] = useState<BadgeRecipient | null>(null);

  if (isPending) {
    return (
      <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
        <div className="grid gap-5 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-60" />
          ))}
        </div>
      </HalftoneSection>
    );
  }

  if (isError || !badge) {
    return (
      <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
        <FormMessage tone="error">Couldn&apos;t load badges. Refresh the page to try again.</FormMessage>
      </HalftoneSection>
    );
  }

  const handleGive = (person: BadgeRecipient) =>
    change(
      { userId: person.id, badge: badge.name, give: true },
      {
        onSuccess: () => toast.success(`@${person.username} now has ${badge.title}`),
        onError: (error) => toast.error(error.message),
      },
    );

  const handleTakeBack = () => {
    if (!takingFrom) return;
    change(
      { userId: takingFrom.id, badge: badge.name, give: false },
      {
        onSuccess: () => toast.success(`${badge.title} taken back from @${takingFrom.username}`),
        onError: (error) => toast.error(error.message),
        onSettled: () => setTakingFrom(null),
      },
    );
  };

  return (
    <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
      <fieldset>
        <legend className={heading}>Pick a badge</legend>
        <p className="mb-6 mt-1 text-base font-medium text-zinc-300">
          Whoever gets it finds it in the Badges tab on their profile and can wear it from there.
        </p>
        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {badges.map((option) => {
            const selected = option.name === badge.name;
            return (
              <label
                key={option.name}
                className={`flex cursor-pointer flex-col items-center border-4 bg-zinc-900 px-3 pb-4 text-center transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-yellow-300 motion-reduce:transition-none ${
                  selected
                    ? "border-yellow-300 shadow-[5px_5px_0_0_#ea580c]"
                    : "border-zinc-700 hover:border-zinc-100"
                }`}
              >
                <input
                  type="radio"
                  name="badge"
                  value={option.name}
                  checked={selected}
                  onChange={() => setPicked(option.name)}
                  className="sr-only"
                />
                <span className="flex h-40 items-center justify-center">
                  <BadgeArt badge={option} />
                </span>
                <span className={`${display.className} text-2xl leading-none tracking-wide`}>
                  {option.title}
                </span>
                <span className="mt-1 text-sm font-medium text-zinc-400">
                  {isAvatarFrame(option.name) ? "Avatar frame" : "Icon next to the name"}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <section aria-labelledby="give-heading" className="mt-14">
        <h2 id="give-heading" className={`${heading} mb-4`}>
          Give {badge.title} to
        </h2>
        <Input
          type="search"
          aria-label="Search people by name or username"
          placeholder="Search by name or @username"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />

        <div aria-live="polite" className="mt-8">
          {!search ? (
            <p className="border-2 border-dashed border-zinc-700 p-5 text-base font-medium text-zinc-400">
              Search for someone to give this badge to.
            </p>
          ) : people.isPending ? (
            <div className="space-y-4">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : people.isError ? (
            <FormMessage tone="error">Couldn&apos;t search. Try again.</FormMessage>
          ) : people.data.length === 0 ? (
            <p className="border-2 border-dashed border-zinc-700 p-5 text-base font-medium text-zinc-400">
              No one matches &ldquo;{search}&rdquo;. Check the spelling, or try part of the name.
            </p>
          ) : (
            <ul className="space-y-4">
              {people.data.map((person) => {
                const has = person.badges.some((b) => b.badgeDefinition.name === badge.name);
                return (
                  <li
                    key={person.id}
                    className="flex items-center gap-4 border-[3px] border-zinc-700 bg-zinc-900 p-3 sm:p-4"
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
                      <p className="truncate text-sm font-medium text-zinc-400">@{person.username}</p>
                    </div>
                    {has ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-base font-semibold text-yellow-300">Has it</span>
                        <IconButton
                          label={`Take ${badge.title} back from @${person.username}`}
                          disabled={isSaving}
                          onClick={() => setTakingFrom(person)}
                        >
                          <Undo2 className="h-5 w-5" aria-hidden="true" />
                        </IconButton>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        className="shrink-0"
                        aria-label={`Give ${badge.title} to @${person.username}`}
                        disabled={isSaving}
                        isLoading={isSaving && variables?.userId === person.id}
                        onClick={() => handleGive(person)}
                      >
                        Give
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={takingFrom !== null}
        onClose={() => setTakingFrom(null)}
        onConfirm={handleTakeBack}
        title="Take this badge back?"
        description={
          takingFrom &&
          `@${takingFrom.username} will lose ${badge.title}, and it comes off if they're wearing it. You can give it again later.`
        }
        confirmLabel="Take it back"
        pendingLabel="Taking it back…"
        isPending={isSaving}
      />
    </HalftoneSection>
  );
};

export default BadgesPanel;
