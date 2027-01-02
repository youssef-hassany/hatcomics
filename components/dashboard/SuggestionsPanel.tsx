"use client";

import React from "react";
import { Lightbulb } from "lucide-react";
import InboxList from "@/components/dashboard/InboxList";
import { HalftoneSection, display } from "@/components/ui/comic";
import { useInbox } from "@/hooks/feedback/useFeedback";

/** Dashboard tab: what people want on the site. */
const SuggestionsPanel = () => {
  const total = useInbox("suggestions").data?.pages[0].total;

  return (
    <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
      <h2 className={`${display.className} mb-4 text-3xl tracking-wide`}>
        Requests & suggestions{!!total && ` (${total.toLocaleString()})`}
      </h2>
      <InboxList
        inbox="suggestions"
        noun="suggestion"
        Icon={Lightbulb}
        emptyTitle="No suggestions yet"
        emptyText="What people send from the Suggestions page shows up here."
      />
    </HalftoneSection>
  );
};

export default SuggestionsPanel;
