import AddItemToListForm from "@/components/lists/AddItemToListForm";
import React from "react";
import { privatePage } from "@/lib/seo";

export const metadata = privatePage("Add to list");

const AddItemToListPage = () => {
  return (
    <div>
      <AddItemToListForm />
    </div>
  );
};

export default AddItemToListPage;
