"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import PageHeader from "@/components/ui/PageHeader";
import { HalftoneSection } from "@/components/ui/comic";
import ComicVineSearch from "@/components/comic-vine/ComicVineSearch";
import AddComicForm from "@/components/comics/AddComicForm";
import { ComicIssue } from "@/types/comic-vine";

const ComicVinePage = () => {
  const [selectedComic, setSelectedComic] = useState<ComicIssue | null>(null);

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Search}
        title="Comic Vine"
        description="Search the Comic Vine database and add comics to the HatComics library."
      />

      <HalftoneSection variant="ink" width="7xl" className="pb-16 pt-6">
        <ComicVineSearch
          onPick={setSelectedComic}
          actionLabel="Add to library"
          defaultType="issue"
          wide
        />
      </HalftoneSection>

      <Modal
        isOpen={!!selectedComic}
        onClose={() => setSelectedComic(null)}
        title="Add to library"
      >
        <AddComicForm selectedComic={selectedComic} onSuccess={() => setSelectedComic(null)} />
      </Modal>
    </div>
  );
};

export default ComicVinePage;
