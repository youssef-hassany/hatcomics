import React, { useState } from "react";
import { Download, Library } from "lucide-react";
import { Button } from "../ui/button";
import { Modal } from "../ui/modal";
import { ImportedComic } from "@/types/Roadmap";
import LocalComicsList from "./LocalComicsForm";
import ExternalComicList from "./ExternalComicList";

interface Props {
  onSelect: (comic: ImportedComic) => void;
  label?: string;
}

/**
 * "Pick from HatComics" / "Search Comic Vine" buttons with their picker modals.
 * Shared by the roadmap and list item forms.
 */
const ComicImportButtons = ({ onSelect, label = "Import a comic" }: Props) => {
  const [localOpen, setLocalOpen] = useState(false);
  const [externalOpen, setExternalOpen] = useState(false);

  const handleSelect = (comic: ImportedComic) => {
    setLocalOpen(false);
    setExternalOpen(false);
    onSelect(comic);
  };

  return (
    <div>
      <p className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-100">
        {label} <span className="text-orange-500" aria-hidden="true">*</span>
      </p>
      <div className="flex flex-col gap-4 sm:flex-row">
        <Button type="button" onClick={() => setLocalOpen(true)} shadow="light">
          <Library className="h-5 w-5" aria-hidden="true" />
          From HatComics
        </Button>
        <Button type="button" variant="secondary" onClick={() => setExternalOpen(true)}>
          <Download className="h-5 w-5" aria-hidden="true" />
          From Comic Vine
        </Button>
      </div>

      <Modal isOpen={localOpen} onClose={() => setLocalOpen(false)} title="Pick from HatComics">
        <LocalComicsList onSelect={handleSelect} />
      </Modal>

      <Modal isOpen={externalOpen} onClose={() => setExternalOpen(false)} title="Search Comic Vine">
        <ExternalComicList onSelect={handleSelect} />
      </Modal>
    </div>
  );
};

export default ComicImportButtons;
