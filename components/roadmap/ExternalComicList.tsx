"use client";

import React from "react";
import ComicVineSearch from "@/components/comic-vine/ComicVineSearch";
import { ComicIssue } from "@/types/comic-vine";
import { ImportedComic } from "@/types/Roadmap";

interface Props {
  onSelect: (comic: ImportedComic) => void;
}

/** Comic Vine picker for roadmap/list items. */
const ExternalComicList = ({ onSelect }: Props) => {
  const handleSelect = (comic: ComicIssue) => {
    onSelect({
      externalId: comic.id,
      description: comic.description,
      name: comic.name,
      image: comic.image.original_url,
      externalSource: "comicvine",
      issueNumber: Number(comic.issue_number) || 0,
    });
  };

  return <ComicVineSearch onPick={handleSelect} />;
};

export default ExternalComicList;
