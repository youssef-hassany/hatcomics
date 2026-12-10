"use client";

import ReportsList from "@/components/reports/ReportsList";
import NotAuthorized from "@/components/common/NotAuthorized";
import PageLoadingSpinner from "@/components/ui/PageLoadingSpinner";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import React from "react";

const DashboardPage = () => {
  const { data: user, isLoading } = useGetLoggedInUser();

  if (isLoading) return <PageLoadingSpinner />;
  if (user?.role !== "owner" && user?.role !== "admin") return <NotAuthorized />;

  return <ReportsList />;
};

export default DashboardPage;
