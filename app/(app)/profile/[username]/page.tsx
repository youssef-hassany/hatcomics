"use client";

import React, { useEffect, useState } from "react";
import { Edit3, Award, Shield, UserX, RefreshCw } from "lucide-react";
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
    <img
      src={
        user.photo ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullname)}&background=f97316&color=fff&size=160`
      }
      alt={user.fullname}
      className={`h-28 w-28 shrink-0 object-cover sm:h-36 sm:w-36 ${className}`}
    />
  );

  return (
    <div className="min-h-screen bg-[#101014] text-zinc-100">
      <HalftoneSection variant="ink" width="5xl" className="pb-12 pt-16 md:pt-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start">
          {/* Avatar: round inside a frame (with room for its overhang), a tilted panel without one */}
          {avatarFrame ? (
            <div className="m-7 w-fit shrink-0 sm:m-9">
              <AvatarFrame frame={avatarFrame}>
                {avatarImg("rounded-full border-2 border-black")}
              </AvatarFrame>
            </div>
          ) : (
            avatarImg("-rotate-2 border-4 border-zinc-100 shadow-[6px_6px_0_0_#ea580c]")
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <SectionHeading as="h1" size="md" className="break-words">
                    {user.fullname}
                  </SectionHeading>
                  <span className="flex h-9 w-9 items-center justify-center border-2 border-zinc-600 bg-zinc-900">
                    <BadgeDisplay badge={activeBadge} size="md" />
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="text-base font-medium text-zinc-400">@{user.username}</span>
                  <ComicBadge
                    tone={roleTones[user.role] ?? "white"}
                    className="inline-flex items-center gap-1.5 capitalize"
                  >
                    {getRoleIcon(user.role)}
                    {user.role.replace(/_/g, " ")}
                  </ComicBadge>
                </div>
              </div>

              {/* CTA */}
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

            {user.bio && (
              <p dir="auto" className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-200">
                {user.bio}
              </p>
            )}

            {/* Stats */}
            <div className="mt-6 flex flex-wrap gap-4">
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
          </div>
        </div>

        {/* Rank progress */}
        <div className="mt-12 border-[3px] border-zinc-700 bg-zinc-900 p-5 sm:p-6">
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
      <span className={`${display.className} block text-3xl leading-none tracking-wide`}>
        {value}
      </span>
      <span className="mt-1 block text-xs font-bold uppercase tracking-wider opacity-80">
        {label}
      </span>
    </>
  );
  const base = "flex min-w-24 flex-col items-center border-[3px] px-5 py-2.5 text-center";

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
