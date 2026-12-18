import CreateListForm from "@/components/lists/CreateListForm";
import React from "react";
import { privatePage } from "@/lib/seo";

export const metadata = privatePage("Create a list");

// ?type=numbered (from "Create a tier list") starts the form as a ranking
const CreateListPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) => {
  const { type } = await searchParams;
  return <CreateListForm initialType={type === "numbered" ? "numbered" : "flat"} />;
};

export default CreateListPage;
