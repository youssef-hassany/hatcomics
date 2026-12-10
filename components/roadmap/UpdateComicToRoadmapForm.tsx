import React, { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { AddEntryRequest, ImportedComic, RoadmapEntry } from "@/types/Roadmap";
import { FormActions } from "../ui/FormPageLayout";
import ImportedItemFields from "./ImportedItemFields";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useUpdateComicInRoadmap } from "@/hooks/roadmaps/useUpdateComicInRoadmap";

interface UpdateComicToRoadmapFormProps {
  entry: RoadmapEntry;
  onCancel: () => void;
}

const UpdateComicToRoadmapForm: React.FC<UpdateComicToRoadmapFormProps> = ({
  entry,
  onCancel,
}) => {
  const router = useRouter();
  const { id: roadmapId } = useParams();

  const [formFields, setFormFields] = useState({
    title: "",
    description: "",
    image: "",
  });

  const [importedComic, setImportedComic] = useState<ImportedComic | null>(
    null
  );

  // Initialize form with existing entry data
  useEffect(() => {
    if (entry) {
      setFormFields({
        title: entry.title,
        description: entry.description || "",
        image: entry.image || entry.comic?.image || "",
      });

      // Set imported comic based on existing entry data
      const existingComic: ImportedComic = {
        name: entry.comicName,
        image: entry.image || entry.comic?.image || "",
        description: entry.comicDescription || entry.comic?.description || "",
        comicId: entry.comicId,
        externalId: entry.externalId ? Number(entry.externalId) : undefined,
        externalSource: entry.externalSource,
        publisher: entry.publisher || entry.comic?.publisher,
        issueNumber: entry.issueNumber
          ? Number(entry.issueNumber)
          : entry.comic?.issueNumber
          ? Number(entry.comic.issueNumber)
          : undefined,
      };

      setImportedComic(existingComic);
    }
  }, [entry]);

  const handleDescriptionChange = (value: string) => {
    setFormFields((prev) => ({ ...prev, description: value }));
  };

  const onSelect = (comic: ImportedComic) => {
    setImportedComic(comic);
    setFormFields({
      description: comic.description,
      image: comic.image,
      title: comic.name,
    });
  };

  const { mutateAsync: updateComicInRoadmap, isPending } =
    useUpdateComicInRoadmap();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!importedComic) {
      toast.error("Import a comic first.");
      return;
    }

    try {
      const updateEntry: AddEntryRequest = {
        title: formFields.title,
        description: formFields.description,
        order: entry.order, // Keep the same order
        comic: {
          id: (importedComic?.externalSource
            ? importedComic.externalId?.toString()
            : importedComic?.comicId?.toString()) as string,
          source: importedComic?.externalSource ? "comicvine" : "local",
          description: importedComic?.description,
          image: importedComic?.image,
          issueNumber: importedComic?.issueNumber?.toString(),
          name: importedComic?.name,
          publisher: importedComic?.publisher || "",
        },
      };

      await updateComicInRoadmap({
        roadmapId: roadmapId as string,
        entryId: entry.id,
        entry: updateEntry,
      });

      toast.success("Comic updated");
      onCancel();
      router.replace(`/roadmaps/${roadmapId}/manage`);
    } catch (error) {
      console.error(error);
      toast.error("Couldn't update the comic. Try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <ImportedItemFields
        title={formFields.title}
        image={formFields.image}
        onTitleChange={(title) => setFormFields((prev) => ({ ...prev, title }))}
        onImport={onSelect}
        titleLabel="Comic name"
        importLabel="Swap the comic"
        description={formFields.description}
        onDescriptionChange={handleDescriptionChange}
      />
      <FormActions>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button isLoading={isPending} type="submit" shadow="light">
          Update comic
        </Button>
      </FormActions>
    </form>
  );
};

export default UpdateComicToRoadmapForm;
