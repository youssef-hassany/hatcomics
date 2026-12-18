import React from "react";
import { HalftoneSection } from "@/components/ui/comic";
import CommunityDirectory from "@/components/community/CommunityDirectory";

/** Discover: the community directory (same content as /community). */
export default function DiscoverTab() {
  return (
    <HalftoneSection variant="ink" width="7xl" className="py-14">
      <p className="mb-10 max-w-2xl text-lg text-zinc-300">
        The stores, creators, translators and pages that keep the Arab comics scene going.
      </p>
      <CommunityDirectory />
    </HalftoneSection>
  );
}
