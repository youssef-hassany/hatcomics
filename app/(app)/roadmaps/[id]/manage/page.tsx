"use client";

import NotAuthorized from "@/components/common/NotAuthorized";
import PageLoadingSpinner from "@/components/ui/PageLoadingSpinner";
import ManageRoadmapForm from "@/components/roadmap/ManageRoadmapForm";
import { useGetRoadmapDetails } from "@/hooks/roadmaps/useGetRoadmapDetails";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { useParams } from "next/navigation";
import React from "react";

const ManageRoadmapPage = () => {
  const { id: roadmapId } = useParams();
  const { data: roadmapData, isLoading: roadmapLoading } = useGetRoadmapDetails(
    roadmapId as string
  );
  const { data: loggedInUser, isLoading: userLoading } = useGetLoggedInUser();

  if (roadmapLoading || userLoading) {
    return <PageLoadingSpinner />;
  }

  if (
    !userLoading &&
    !roadmapLoading &&
    roadmapData?.creator.id !== loggedInUser?.id
  ) {
    return <NotAuthorized />;
  }

  return roadmapData ? <ManageRoadmapForm roadmap={roadmapData} /> : null;
};

export default ManageRoadmapPage;
