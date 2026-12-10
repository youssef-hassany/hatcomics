import React from "react";
import { Plus, GripVertical, Edit, Trash2 } from "lucide-react";
import Link from "next/link";
import { RoadmapEntry } from "@/types/Roadmap";
import { Button } from "../ui/button";
import IconButton from "../ui/IconButton";
import { ComicButton, display } from "@/components/ui/comic";

interface ComicsGridProps {
  comics: RoadmapEntry[];
  onReorderClick: () => void;
  roadmapId: string;
  onEditComic?: (comic: RoadmapEntry) => void;
  onDeleteComic?: (comicId: string) => void;
}

const ComicsReorderGrid: React.FC<ComicsGridProps> = ({
  comics,
  onReorderClick,
  roadmapId,
  onEditComic,
  onDeleteComic,
}) => {
  const handleEditClick = (e: React.MouseEvent, comic: RoadmapEntry) => {
    e.preventDefault();
    e.stopPropagation();
    onEditComic?.(comic);
  };

  const handleDeleteClick = (e: React.MouseEvent, comic: RoadmapEntry) => {
    e.preventDefault();
    e.stopPropagation();
    onDeleteComic?.(comic.id);
  };

  const addHref = `/roadmaps/${roadmapId}/add-comic/${comics.length + 1}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className={`${display.className} text-3xl tracking-wide text-zinc-100`}>
          Comics <span className="text-orange-500">({comics.length})</span>
        </h3>
        {comics.length > 1 && (
          <Button type="button" variant="secondary" onClick={onReorderClick}>
            <GripVertical className="h-4 w-4" aria-hidden="true" />
            Reorder
          </Button>
        )}
      </div>

      {comics.length > 0 ? (
        <ol className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4">
          {comics.map((comic, index) => (
            <li key={comic.id} className="relative">
              <span
                className={`${display.className} absolute -left-2 -top-3 z-10 flex h-8 w-8 items-center justify-center border-2 border-black bg-yellow-300 text-lg text-black`}
              >
                {index + 1}
              </span>
              <img
                src={comic.image ? comic.image : comic.comic?.image}
                alt=""
                className="aspect-[2/3] w-full border-4 border-zinc-100 object-cover shadow-[4px_4px_0_0_#ea580c]"
              />
              <h4 dir="auto" className="mt-3 truncate text-base font-bold text-zinc-100">
                {comic.title}
              </h4>
              <div className="mt-1 flex gap-1">
                <IconButton label={`Edit ${comic.title}`} onClick={(e) => handleEditClick(e, comic)}>
                  <Edit className="h-4 w-4" />
                </IconButton>
                <IconButton
                  label={`Remove ${comic.title}`}
                  onClick={(e) => handleDeleteClick(e, comic)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>
            </li>
          ))}

          <li>
            <Link
              href={addHref}
              className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-2 border-4 border-dashed border-zinc-600 text-zinc-300 transition-colors hover:border-yellow-300 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
            >
              <Plus className="h-10 w-10" aria-hidden="true" />
              <span className="font-bold">Add comic</span>
            </Link>
          </li>
        </ol>
      ) : (
        <div className="border-4 border-dashed border-zinc-700 p-10 text-center">
          <p className="mb-5 text-lg text-zinc-300">
            No comics yet. Add the first stop on your roadmap.
          </p>
          <ComicButton href={addHref} size="sm" icon={<Plus className="h-5 w-5" />}>
            Add first comic
          </ComicButton>
        </div>
      )}
    </div>
  );
};

export default ComicsReorderGrid;
