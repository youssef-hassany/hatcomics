import React, { useState, useRef } from "react";
import { GripVertical, Check, X, Plus, Trash2 } from "lucide-react";
import { ListEntry } from "@/types/List";
import { useReorderListItems } from "@/hooks/lists/useReorderListItems";
import { toast } from "sonner";
import { Button } from "../ui/button";
import IconButton from "../ui/IconButton";
import { FormActions } from "../ui/FormPageLayout";
import { ComicButton, display } from "@/components/ui/comic";
import DeleteItemFromListModal from "./DeleteItemFromListModal";

interface ListItemsReorderComponentProps {
  items: ListEntry[];
  onCancel: () => void;
  listId: string;
}

const ListItemsReorderComponent: React.FC<ListItemsReorderComponentProps> = ({
  items,
  onCancel,
  listId,
}) => {
  const [selectedItemForDelete, setSelectedItemForDelete] = useState<
    string | null
  >(null);

  const [tempItems, setTempItems] = useState<ListEntry[]>([...items]);
  const [draggedItem, setDraggedItem] = useState<ListEntry | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Desktop drag handlers
  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    item: ListEntry
  ): void => {
    setDraggedItem(item);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>,
    targetItem: ListEntry
  ): void => {
    e.preventDefault();
    reorderItems(draggedItem, targetItem);
  };

  // Touch handlers for mobile
  const handleTouchStart = (
    e: React.TouchEvent<HTMLDivElement>,
    item: ListEntry,
    index: number
  ): void => {
    e.preventDefault();
    setDraggedItem(item);
    setDraggedIndex(index);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>): void => {
    if (!draggedItem || draggedIndex === -1) return;

    e.preventDefault();

    const touch = e.touches[0];
    const containerRect = containerRef.current?.getBoundingClientRect();

    if (!containerRect) return;

    const elements = containerRef.current?.querySelectorAll("[data-item-id]");
    if (!elements) return;

    let targetIndex = -1;
    elements.forEach((element, index) => {
      const rect = element.getBoundingClientRect();
      if (
        touch.clientX >= rect.left &&
        touch.clientX <= rect.right &&
        touch.clientY >= rect.top &&
        touch.clientY <= rect.bottom &&
        index !== draggedIndex
      ) {
        targetIndex = index;
      }
    });

    if (targetIndex !== -1 && targetIndex !== draggedIndex) {
      const newItems = [...tempItems];
      const [removed] = newItems.splice(draggedIndex, 1);
      newItems.splice(targetIndex, 0, removed);

      const updatedItems = newItems.map((item, index) => ({
        ...item,
        order: index + 1,
      }));

      setTempItems(updatedItems);
      setDraggedIndex(targetIndex);
    }
  };

  const handleTouchEnd = (): void => {
    setDraggedItem(null);
    setDraggedIndex(-1);
  };

  // Common reorder logic
  const reorderItems = (
    draggedItem: ListEntry | null,
    targetItem: ListEntry
  ): void => {
    if (!draggedItem || draggedItem.id === targetItem.id) return;

    const draggedIdx = tempItems.findIndex((i) => i.id === draggedItem.id);
    const targetIdx = tempItems.findIndex((i) => i.id === targetItem.id);

    const newItems = [...tempItems];
    const [removed] = newItems.splice(draggedIdx, 1);
    newItems.splice(targetIdx, 0, removed);

    const updatedItems = newItems.map((item, index) => ({
      ...item,
      order: index + 1,
    }));

    setTempItems(updatedItems);
    setDraggedItem(null);
  };

  const { mutateAsync: reorder, isPending: isLoading } =
    useReorderListItems(listId);

  const handleSubmitReorder = async () => {
    const updatedOrder = tempItems.map((item) => ({
      entryId: item.id,
      newOrder: item.order,
    }));

    try {
      await reorder({ listId, newOrder: { entryOrders: updatedOrder } });
      toast.success("Order saved");
      onCancel();
    } catch (error) {
      console.error(error);
      toast.error("Couldn't save the new order. Try again.");
    }
  };

  return (
    <div className="space-y-6">
      <p className="flex items-center gap-2 text-base font-medium text-zinc-300">
        <GripVertical className="h-5 w-5 text-yellow-300" aria-hidden="true" />
        <span className="hidden sm:inline">Drag items to put them in order.</span>
        <span className="sm:hidden">Touch and drag items to put them in order.</span>
      </p>

      {/* Items, drag & drop */}
      <div ref={containerRef} className="space-y-3">
        {tempItems.map((item, index) => (
          <div
            key={item.id}
            data-item-id={item.id}
            draggable
            onDragStart={(e) => handleDragStart(e, item)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, item)}
            onTouchStart={(e) => handleTouchStart(e, item, index)}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`flex cursor-move select-none items-center gap-4 border-[3px] bg-zinc-900 p-3 transition-colors touch-none motion-reduce:transition-none ${
              draggedItem?.id === item.id
                ? "border-yellow-300 opacity-60"
                : "border-zinc-700 hover:border-zinc-400"
            }`}
            style={{
              touchAction: "none",
              userSelect: "none",
              WebkitUserSelect: "none",
              WebkitTouchCallout: "none",
            }}
          >
            <span
              className={`${display.className} flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-yellow-300 text-xl text-black`}
            >
              {index + 1}
            </span>
            <GripVertical className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden="true" />

            {item.image && (
              <img
                src={item.image}
                alt=""
                className="pointer-events-none h-16 w-12 shrink-0 border-2 border-black object-cover"
                draggable={false}
              />
            )}

            <h3 dir="auto" className="min-w-0 flex-1 truncate text-lg font-bold text-zinc-100">
              {item.title}
            </h3>

            <IconButton
              label={`Remove ${item.title}`}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedItemForDelete(item.id);
              }}
              onTouchStart={(e) => e.stopPropagation()}
              className="text-red-400 hover:text-red-300"
            >
              <Trash2 className="h-5 w-5" />
            </IconButton>
          </div>
        ))}
      </div>

      <ComicButton
        href={`/lists/${listId}/add-item`}
        size="sm"
        variant="yellow"
        shadow="orange"
        icon={<Plus className="h-5 w-5" />}
      >
        Add item
      </ComicButton>

      <FormActions>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isLoading}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="button" onClick={handleSubmitReorder} isLoading={isLoading} shadow="light">
          {!isLoading && <Check className="h-4 w-4" aria-hidden="true" />}
          {isLoading ? "Saving…" : "Save order"}
        </Button>
      </FormActions>

      <DeleteItemFromListModal
        entryId={selectedItemForDelete}
        isOpen={!!selectedItemForDelete}
        listId={listId}
        onClose={() => setSelectedItemForDelete(null)}
      />
    </div>
  );
};

export default ListItemsReorderComponent;
