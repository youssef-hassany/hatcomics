"use client";

import React, { useEffect, useState } from "react";
import { Edit3, Award, BarChart3, Shield, UserX, RefreshCw } from "lucide-react";
import { useGetUserByUsername } from "@/hooks/user/useGetUserByUsername";
import { useParams } from "next/navigation";
import ProfilePageSkeleton from "@/components/profile/ProfilePageSkeleton";
import FollowHandler from "@/components/profile/FollowHandler";
import { useFollowModalStore } from "@/store/followListsStore";
import FollowersListModal from "@/components/profile/FollowersListModal";
import FollowingListModal from "@/components/profile/FollowingListModal";
import ProfileContent from "@/components/profile/ProfileContent";
import { Button } from "@/components/ui/button";
import EditProfileModal from "@/components/profile/EditProfileModal";
import UserBannedMsg from "@/components/common/UserBannedMsg";
import { UnBanUserModal } from "@/components/user/UnBanUserModal";
import { resolveActiveBadge, resolveAvatarFrame } from "@/lib/active-badge-resolver";
import { AvatarFrame } from "@/components/avatar-frames";
import BadgeDisplay from "@/components/ui/badge-display";
import RankProgressBar from "@/components/ui/RankProgressBar";
import StatusScreen from "@/components/ui/StatusScreen";
import UserPhoto from "@/components/ui/UserPhoto";
import {
  ComicBadge,
  ComicButton,
  HalftoneSection,
  SectionHeading,
  display,
} from "@/components/ui/comic";

const ProfilePage = () => {
  const { username } = useParams();
  const { openFollowersModal, openFollowingModal } = useFollowModalStore();

  const {
    data: user,
    isLoading,
    error,
    refetch,
  } = useGetUserByUsername(username as string);

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isFollowed, setIsFollowed] = useState(user?.isFollowed);

  useEffect(() => {
    setIsFollowed(user?.isFollowed);
  }, [user]);

  if (isLoading) return <ProfilePageSkeleton />;

  if (error || !user) {
    return (
      <StatusScreen
        icon={<UserX />}
        sticker="Huh?"
        stickerTone="yellow"
        title="Profile not found"
        description="We couldn't load this profile. Check the username, or try again."
        showSupport={false}
        actions={
          <ComicButton size="sm" onClick={() => refetch()} icon={<RefreshCw className="h-5 w-5" />}>
            Try again
          </ComicButton>
        }
      />
    );
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "owner":
      case "admin":
        return <Shield className="h-3.5 w-3.5" aria-hidden="true" />;
      case "content_creator":
        return <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />;
      default:
        return <Award className="h-3.5 w-3.5" aria-hidden="true" />;
    }
  };

  if (user.isBanned) {
    return (
      <>
        <UserBannedMsg isBanned={user.isBanned} userId={user.id} />
        <UnBanUserModal />
      </>
    );
  }


  // Resolve the active badge (special or rank-based)
  const activeBadge = resolveActiveBadge(user.points, user.badges ?? []);
  const avatarFrame = resolveAvatarFrame(user.badges);
  const avatarImg = (className: string) => (
    <UserPhoto
      photo={user.photo}
      fallback={`https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullname)}&background=f97316&color=fff&size=160`}
      alt={user.fullname}
      className={`h-20 w-20 shrink-0 object-cover sm:h-36 sm:w-36 ${className}`}
    />
  );

  return (
    <div className="min-h-screen bg-[#101014] text-zinc-100">
      <HalftoneSection variant="ink" width="5xl" className="pb-12 pt-16 md:pt-12">
        {/* Phones: avatar beside the name, then the button and stats full width.
            Wider: avatar on the left, button top right, bio and stats under the name. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start sm:gap-x-8 sm:gap-y-0">
          {/* Avatar: round inside a frame (with room for its overhang), a tilted panel without one */}
          <div className="sm:row-span-2">
            {avatarFrame ? (
              <div className="m-5 w-fit shrink-0 sm:m-9">
                <AvatarFrame frame={avatarFrame}>
                  {avatarImg("rounded-full border-2 border-black")}
                </AvatarFrame>
              </div>
            ) : (
              avatarImg(
                "-rotate-2 border-[3px] border-zinc-100 shadow-[4px_4px_0_0_#ea580c] sm:border-4 sm:shadow-[6px_6px_0_0_#ea580c]"
              )
            )}
          </div>

          {/* Name, username, role */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <SectionHeading
                as="h1"
                size="md"
                className="min-w-0 break-words [&>h1]:text-3xl sm:[&>h1]:text-4xl lg:[&>h1]:text-5xl"
              >
                {user.fullname}
              </SectionHeading>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-zinc-600 bg-zinc-900 sm:h-9 sm:w-9">
                <BadgeDisplay badge={activeBadge} size="md" />
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="min-w-0 truncate text-sm font-medium text-zinc-400 sm:text-base">
                @{user.username}
              </span>
              <ComicBadge
                tone={roleTones[user.role] ?? "white"}
                className="inline-flex items-center gap-1.5 capitalize"
              >
                {getRoleIcon(user.role)}
                {user.role.replace(/_/g, " ")}
              </ComicBadge>
            </div>
          </div>

          {/* CTA: full width on phones */}
          <div className="col-span-2 sm:col-span-1 [&>button]:w-full sm:[&>button]:w-auto">
            {user.isOwnProfile ? (
              <Button
                type="button"
                variant="secondary"
                shadow="orange"
                onClick={() => setIsEditProfileOpen(true)}
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Edit profile
              </Button>
            ) : (
              <FollowHandler
                isFollowed={!!isFollowed}
                setIsFollowed={setIsFollowed}
                userId={user.id}
              />
            )}
          </div>

          {/* Bio and stats */}
          <div className="col-span-2 min-w-0 sm:col-start-2">
            {user.bio && (
              <p dir="auto" className="mb-5 max-w-2xl text-base leading-relaxed text-zinc-200 sm:mb-0 sm:mt-5 sm:text-lg">
                {user.bio}
              </p>
            )}

            {/* Stats: one row of three on phones */}
            <div className="grid grid-cols-3 gap-3 sm:mt-6 sm:flex sm:flex-wrap sm:gap-4">
              <StatPill label="Points" value={user.points.toLocaleString()} accent />
              <StatPill
                label="Followers"
                value={user.followersCount}
                onClick={() => openFollowersModal(user.username)}
              />
              <StatPill
                label="Following"
                value={user.followingCount}
                onClick={() => openFollowingModal(user.username)}
              />
            </div>
            <ComicButton
              size="sm"
              variant="yellow"
              shadow="orange"
              href={`/profile/${user.username}/stats`}
              className="mt-6 w-full sm:w-auto"
            >
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
              Reading stats
            </ComicButton>
          </div>
        </div>

        {/* Rank progress */}
        <div className="mt-8 border-[3px] border-zinc-700 bg-zinc-900 p-4 sm:mt-12 sm:p-6">
          <RankProgressBar points={user.points} />
        </div>
      </HalftoneSection>

      {/* Content tabs */}
      <ProfileContent username={username as string} userProfileData={user} />

      <FollowersListModal />
      <FollowingListModal />
      <EditProfileModal
        user={user}
        isEditProfileOpen={isEditProfileOpen}
        setIsEditProfileOpen={setIsEditProfileOpen}
      />
    </div>
  );
};

const roleTones: Record<string, "yellow" | "orange" | "sky" | "white" | "red"> = {
  owner: "orange",
  admin: "red",
  content_creator: "sky",
  translator: "white",
  seller: "yellow",
  user: "white",
};

/* ── Stat helper ── */
interface StatPillProps {
  label: string;
  value: string | number;
  accent?: boolean;
  onClick?: () => void;
}

const StatPill = ({ label, value, accent, onClick }: StatPillProps) => {
  const inner = (
    <>
      <span className={`${display.className} block text-2xl leading-none tracking-wide sm:text-3xl`}>
        {value}
      </span>
      <span className="mt-1 block truncate text-[0.7rem] font-bold uppercase tracking-wide opacity-80 sm:text-xs sm:tracking-wider">
        {label}
      </span>
    </>
  );
  const base =
    "flex min-w-0 flex-col items-center border-[3px] px-2 py-2 text-center sm:min-w-24 sm:px-5 sm:py-2.5";

  if (!onClick) {
    return (
      <div
        className={`${base} ${
          accent
            ? "border-black bg-yellow-300 text-black shadow-[4px_4px_0_0_#ea580c]"
            : "border-zinc-600 text-zinc-100"
        }`}
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${value} ${label.toLowerCase()}. Show the list`}
      className={`${base} cursor-pointer border-zinc-600 text-zinc-100 transition-colors hover:border-yellow-300 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none`}
    >
      {inner}
    </button>
  );
};

export default ProfilePage;
