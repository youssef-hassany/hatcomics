import CreateListForm from "@/components/lists/CreateListForm";
import React from "react";
import { privatePage } from "@/lib/seo";

export const metadata = privatePage("Create a list");

const CreateListPage = () => {
  return <CreateListForm />;
};

export default CreateListPage;
