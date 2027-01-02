"use client";

import React, { Suspense } from "react";
import {
  Award,
  BarChart3,
  Flag,
  Gavel,
  LayoutDashboard,
  Lightbulb,
  Megaphone,
  MessageSquare,
  UserCog,
} from "lucide-react";
import NotAuthorized from "@/components/common/NotAuthorized";
import AnnouncementsPanel from "@/components/dashboard/AnnouncementsPanel";
import BadgesPanel from "@/components/dashboard/BadgesPanel";
import BansPanel from "@/components/dashboard/BansPanel";
import FeedbackPanel from "@/components/dashboard/FeedbackPanel";
import RolesPanel from "@/components/dashboard/RolesPanel";
import StatsPanel from "@/components/dashboard/StatsPanel";
import SuggestionsPanel from "@/components/dashboard/SuggestionsPanel";
import ReportsList from "@/components/reports/ReportsList";
import PageHeader from "@/components/ui/PageHeader";
import PageLoadingSpinner from "@/components/ui/PageLoadingSpinner";
import { PageTabPanel, PageTabs, useTabParam, type PageTab } from "@/components/ui/PageTabs";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";

type TabId = "stats" | "feedback" | "suggestions" | "reports" | "bans" | "roles" | "badges" | "notify";
const TABS: readonly PageTab<TabId>[] = [
  { id: "stats", label: "Stats", Icon: BarChart3 },
  { id: "feedback", label: "Feedback", Icon: MessageSquare },
  { id: "suggestions", label: "Suggestions", Icon: Lightbulb },
  { id: "reports", label: "Reports", Icon: Flag },
  { id: "bans", label: "Bans", Icon: Gavel },
  { id: "roles", label: "Roles", Icon: UserCog },
  { id: "badges", label: "Badges", Icon: Award },
  { id: "notify", label: "Notify", Icon: Megaphone },
];

/** /dashboard: site numbers, feedback, suggestions, flagged content, bans, roles, giving badges and announcements. Admins and the owner only. */
const DashboardContent = () => {
  const { data: user, isLoading } = useGetLoggedInUser();
  const [active, selectTab] = useTabParam(TABS);

  if (isLoading) return <PageLoadingSpinner />;
  if (user?.role !== "owner" && user?.role !== "admin") return <NotAuthorized />;

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={LayoutDashboard}
        title="Dashboard"
        description="Site numbers, feedback, suggestions, reported content, bans, roles, badges and announcements."
        width="5xl"
      >
        <PageTabs
          tabs={TABS}
          active={active}
          onChange={selectTab}
          label="Dashboard"
          idPrefix="dashboard"
          className="mt-10"
        />
      </PageHeader>

      {/* Only the open tab renders, so only its data loads */}
      <PageTabPanel idPrefix="dashboard" active={active}>
        {active === "stats" && <StatsPanel />}
        {active === "feedback" && <FeedbackPanel />}
        {active === "suggestions" && <SuggestionsPanel />}
        {active === "reports" && <ReportsList />}
        {active === "bans" && <BansPanel />}
        {active === "roles" && <RolesPanel />}
        {active === "badges" && <BadgesPanel />}
        {active === "notify" && <AnnouncementsPanel />}
      </PageTabPanel>
    </div>
  );
};

// useSearchParams needs a Suspense boundary
const DashboardPage = () => (
  <Suspense fallback={<div className="min-h-screen bg-[#101014]" />}>
    <DashboardContent />
  </Suspense>
);

export default DashboardPage;
