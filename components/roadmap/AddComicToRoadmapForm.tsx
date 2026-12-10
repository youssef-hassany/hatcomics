import React, { useState } from "react";
import { Map } from "lucide-react";
import { Button } from "../ui/button";
import { AddEntryRequest, ImportedComic } from "@/types/Roadmap";
import FormPageLayout, { FormActions } from "../ui/FormPageLayout";
import ImportedItemFields from "./ImportedItemFields";
import { useParams, useRouter } from "next/navigation";
import { useAddComicToRoadmap } from "@/hooks/roadmaps/useAddComicToRoadmap";
import { toast } from "sonner";

const AddComicToRoadmapForm: React.FC = () => {
  const router = useRouter();
  const { id: roadmapId, order } = useParams();

  const [formFields, setFormFields] = useState({
    title: "",
    description: "",
    image: "",
  });

  const [importedComic, setImportedComic] = useState<ImportedComic | null>(
    null
  );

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

  const { mutateAsync: addComicToRoadmap, isPending } = useAddComicToRoadmap();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      const entry: AddEntryRequest = {
        title: formFields.title,
        description: formFields.description,
        order: Number(order),
        comic: {
          id: (importedComic?.externalSource
            ? importedComic.externalId?.toString()
            : importedComic?.comicId?.toString()) as string,
          source: importedComic?.externalSource ? "comicvine" : "local",
          description: importedComic?.description,
          image: importedComic?.image,
          issueNumber: importedComic?.issueNumber?.toString(),
          name: formFields.title,
          publisher: "",
        },
      };

      await addComicToRoadmap({ roadmapId: roadmapId as string, entry });

      setFormFields({
        title: "",
        description: "",
        image: "",
      });
      setImportedComic(null);
      toast.success("Comic added");
      router.replace(`/roadmaps/${roadmapId}/manage`);
    } catch (error) {
      console.error(error);
      toast.error("Couldn't add the comic. Try again.");
    }
  };

  return (
    <FormPageLayout
      Icon={Map}
      title="Add a comic"
      description="Add the next stop on your roadmap. Import it, then describe why it belongs here."
      headerAction={
        <Button
          type="button"
          variant="secondary"
          shadow="orange"
          onClick={() => router.push(`/roadmaps/${roadmapId}/manage`)}
        >
          Back
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-8">
        <ImportedItemFields
          title={formFields.title}
          image={formFields.image}
          onTitleChange={(title) => setFormFields((prev) => ({ ...prev, title }))}
          onImport={onSelect}
          titleLabel="Comic name"
          description={formFields.description}
          onDescriptionChange={handleDescriptionChange}
        />
        <FormActions>
          <Button isLoading={isPending} type="submit" shadow="light">
            Add comic
          </Button>
        </FormActions>
      </form>
    </FormPageLayout>
  );
};

export default AddComicToRoadmapForm;
