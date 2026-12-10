import React, { useState, useRef } from "react";
import { GripVertical, Check, X } from "lucide-react";
import { ComicToReOrder } from "@/types/Roadmap";
import { useReorderComics } from "@/hooks/roadmaps/useReorderComics";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { FormActions } from "../ui/FormPageLayout";
import { display } from "@/components/ui/comic";

interface ComicsReorderComponentProps {
  comics: ComicToReOrder[];
  onCancel: () => void;
  roadmapId: string;
}

const ComicsReorderComponent: React.FC<ComicsReorderComponentProps> = ({
  comics,
  onCancel,
  roadmapId,
}) => {
  const [tempComics, setTempComics] = useState<ComicToReOrder[]>([...comics]);
  const [draggedItem, setDraggedItem] = useState<ComicToReOrder | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Desktop drag handlers (keep for desktop support)
  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    comic: ComicToReOrder
  ): void => {
    setDraggedItem(comic);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>,
    targetComic: ComicToReOrder
  ): void => {
    e.preventDefault();
    reorderComics(draggedItem, targetComic);
  };

  // Touch handlers for mobile
  const handleTouchStart = (
    e: React.TouchEvent<HTMLDivElement>,
    comic: ComicToReOrder,
    index: number
  ): void => {
    // Prevent default to avoid text selection and image dragging
    e.preventDefault();

    setDraggedItem(comic);
    setDraggedIndex(index);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>): void => {
    if (!draggedItem || draggedIndex === -1) return;

    e.preventDefault(); // Prevent scrolling while dragging

    const touch = e.touches[0];
    const containerRect = containerRef.current?.getBoundingClientRect();

    if (!containerRect) return;

    // Find which comic we're hovering over
    const elements = containerRef.current?.querySelectorAll("[data-comic-id]");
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

    // If we found a valid target, reorder immediately for visual feedback
    if (targetIndex !== -1 && targetIndex !== draggedIndex) {
      const newComics = [...tempComics];
      const [removed] = newComics.splice(draggedIndex, 1);
      newComics.splice(targetIndex, 0, removed);

      // Update order property
      const updatedComics = newComics.map((comic, index) => ({
        ...comic,
        order: index + 1,
      }));

      setTempComics(updatedComics);
      setDraggedIndex(targetIndex);
    }
  };

  const handleTouchEnd = (): void => {
    setDraggedItem(null);
    setDraggedIndex(-1);
  };

  // Common reorder logic
  const reorderComics = (
    draggedComic: ComicToReOrder | null,
    targetComic: ComicToReOrder
  ): void => {
    if (!draggedComic || draggedComic.id === targetComic.id) return;

    const draggedIdx = tempComics.findIndex((c) => c.id === draggedComic.id);
    const targetIdx = tempComics.findIndex((c) => c.id === targetComic.id);

    const newComics = [...tempComics];
    const [removed] = newComics.splice(draggedIdx, 1);
    newComics.splice(targetIdx, 0, removed);

    // Update order property
    const updatedComics = newComics.map((comic, index) => ({
      ...comic,
      order: index + 1,
    }));

    setTempComics(updatedComics);
    setDraggedItem(null);
  };

  const handleCancelReorder = (): void => {
    onCancel();
  };

  const { mutateAsync: reOrderComics, isPending } = useReorderComics(roadmapId);

  const handleSubmitReorder = async () => {
    try {
      let updatedOrder: Array<{
        entryId: string;
        newOrder: number;
      }> = [];

      tempComics.forEach((comic) => {
        updatedOrder = [
          ...updatedOrder,
          { entryId: comic.id, newOrder: comic.order },
        ];
      });

      await reOrderComics({
        roadmapId,
        newOrder: { entryOrders: updatedOrder },
      });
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
        <span className="hidden sm:inline">Drag comics to put them in reading order.</span>
        <span className="sm:hidden">Touch and drag comics to put them in reading order.</span>
      </p>

      <div
        ref={containerRef}
        className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4"
      >
        {tempComics.map((comic, index) => (
          <div
            key={comic.id}
            data-comic-id={comic.id}
            draggable
            onDragStart={(e) => handleDragStart(e, comic)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, comic)}
            onTouchStart={(e) => handleTouchStart(e, comic, index)}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`relative cursor-move select-none touch-none ${
              draggedItem?.id === comic.id ? "opacity-50" : ""
            }`}
            style={{
              touchAction: "none",
              userSelect: "none",
              WebkitUserSelect: "none",
              WebkitTouchCallout: "none",
            }}
          >
            <span
              className={`${display.className} absolute -left-2 -top-3 z-10 flex h-8 w-8 items-center justify-center border-2 border-black bg-yellow-300 text-lg text-black`}
            >
              {index + 1}
            </span>
            <div className="relative border-4 border-dashed border-yellow-300">
              <img
                src={comic.image}
                alt=""
                className="pointer-events-none aspect-[2/3] w-full object-cover"
                draggable={false}
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <GripVertical className="h-8 w-8 text-yellow-300" aria-hidden="true" />
              </div>
            </div>
            <h3 dir="auto" className="mt-3 truncate text-base font-bold text-zinc-100">
              {comic.title}
            </h3>
          </div>
        ))}
      </div>

      <FormActions>
        <Button type="button" variant="secondary" onClick={handleCancelReorder} disabled={isPending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button isLoading={isPending} type="button" onClick={handleSubmitReorder} shadow="light">
          {!isPending && <Check className="h-4 w-4" aria-hidden="true" />}
          Save order
        </Button>
      </FormActions>
    </div>
  );
};

export default ComicsReorderComponent;
