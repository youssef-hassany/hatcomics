import React from "react";
import NumberedList from "./NumberedList";
import FlatList from "./FlatList";
import { EmptyState } from "@/components/ui/comic";
import { List } from "lucide-react";

interface Props {
  items: {
    id: string;
    listId: string;
    title: string;
    description: string | null;
    image: string | null;
    order: number | null;
  }[];
  type?: "flat" | "numbered";
}

const ListItems = ({ items, type = "flat" }: Props) => {
  if (items.length === 0)
    return (
      <EmptyState
        icon={<List />}
        title="No items yet"
        description="This list is still empty. Check back once its owner adds some comics."
      />
    );

  return type === "numbered" ? <NumberedList items={items} /> : <FlatList items={items} />;
};

export default ListItems;
