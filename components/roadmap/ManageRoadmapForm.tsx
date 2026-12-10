import React, { useState } from "react";
import { Map } from "lucide-react";
import { Input } from "../ui/Input";
import FormPageLayout, { FormActions } from "../ui/FormPageLayout";
import { ComicBadge, ComicButton } from "@/components/ui/comic";
import RichTextEditor from "../ui/RichTextEditor";
import ComicsReorderComponent from "./ComicsReorderComponent";
import { RoadmapEntry, RoadmapType } from "@/types/Roadmap";
import ComicsReorderGrid from "./ComicsReorderGrid";
import { Button } from "../ui/button";
import { getOrdersFromEntries } from "@/lib/utils";
import { Modal } from "../ui/modal";
import UpdateComicToRoadmapForm from "./UpdateComicToRoadmapForm";
import { usePostRoadmap } from "@/hooks/roadmaps/usePostRoadmap";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import DeleteRoadmapModal from "./DeleteRoadmapModal";
import { useUpdateRoadmap } from "@/hooks/roadmaps/useUpdateRoadmap";
import DeleteComicFromRoadmapModal from "./DeleteComicFromRoadmapModal";

interface Props {
  roadmap: RoadmapType;
}

const ManageRoadmapForm: React.FC<Props> = ({ roadmap }) => {
  const router = useRouter();

  const [formFields, setFormFields] = useState({
    title: roadmap?.title || "",
    description: roadmap?.description || "",
    image: "",
  });

  const [isReordering, setIsReordering] = useState<boolean>(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormFields((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedEntryForUpdate, setSelectedEntryForUpdate] =
    useState<RoadmapEntry | null>(null);
  const [selectedEntryForDelete, setSelectedEntryForDelete] = useState<
    string | null
  >(null);

  const handleDescriptionChange = (value: string) => {
    setFormFields((prev) => ({ ...prev, description: value }));
  };

  const handleReorderClick = (): void => {
    setIsReordering(true);
  };

  const handleReorderCancel = (): void => {
    setIsReordering(false);
  };

  const { mutateAsync: postRoadamap, isPending: isPosting } = usePostRoadmap();
  const handlePost = async () => {
    try {
      await postRoadamap(roadmap.id);
      toast.success("Roadmap posted. You earned 10 points.");
      router.replace(`/roadmaps/${roadmap.id}`);
    } catch (error) {
      console.error(error);
      toast.error("Couldn't post the roadmap. Try again.");
    }
  };

  const closeUpdateModal = () => {
    setSelectedEntryForUpdate(null);
  };

  const { mutateAsync: updateRoadmap, isPending: isUpdating } =
    useUpdateRoadmap();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      await updateRoadmap({
        roadmapId: roadmap.id,
        title: formFields.title,
        description: formFields.description,
      });
      toast.success("Roadmap saved");
    } catch (error) {
      console.error(error);
      toast.error("Couldn't save the roadmap. Try again.");
    }
  };

  return (
    <FormPageLayout
      Icon={Map}
      title="Manage roadmap"
      description="Edit the details, add and arrange comics, then post it."
      headerAction={
        roadmap.isPublic ? (
          <ComicButton href={`/roadmaps/${roadmap.id}`} size="sm" variant="outline" shadow="orange">
            View roadmap
          </ComicButton>
        ) : (
          <ComicBadge tone="yellow">Draft</ComicBadge>
        )
      }
    >
      <form onSubmit={handleSubmit} className="space-y-10">
        <Input
          id="title"
          name="title"
          label="Title"
          value={formFields.title}
          onChange={handleInputChange}
          placeholder="e.g., Starting with X-Men"
          required
          className="text-xl font-bold"
        />

        <div>
          <p className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-100">
            Description
          </p>
          <RichTextEditor
            value={formFields.description}
            onChange={handleDescriptionChange}
          />
        </div>

        <fieldset>
          <legend className="sr-only">Comics</legend>
          {isReordering ? (
            <ComicsReorderComponent
              comics={getOrdersFromEntries(roadmap.entries)}
              onCancel={handleReorderCancel}
              roadmapId={roadmap.id}
            />
          ) : (
            <ComicsReorderGrid
              comics={roadmap.entries}
              onReorderClick={handleReorderClick}
              roadmapId={roadmap.id}
              onEditComic={setSelectedEntryForUpdate}
              onDeleteComic={setSelectedEntryForDelete}
            />
          )}
        </fieldset>

        {!isReordering && (
          <FormActions className="sm:justify-between">
            <Button type="button" variant="danger" onClick={() => setIsDeleteOpen(true)}>
              Delete roadmap
            </Button>
            <div className="flex flex-col-reverse gap-4 sm:flex-row">
              <Button
                disabled={isUpdating}
                isLoading={isUpdating}
                type="submit"
                variant={roadmap.isPublic ? "primary" : "secondary"}
                shadow={roadmap.isPublic ? "light" : undefined}
              >
                Save changes
              </Button>
              {!roadmap.isPublic && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePost}
                  disabled={roadmap.entries.length === 0}
                  isLoading={isPosting}
                  title={roadmap.entries.length === 0 ? "Add at least one comic first" : undefined}
                >
                  Post roadmap
                </Button>
              )}
            </div>
          </FormActions>
        )}
        {!isReordering && !roadmap.isPublic && roadmap.entries.length === 0 && (
          <p className="-mt-6 text-right text-sm text-zinc-400">
            Add at least one comic before posting.
          </p>
        )}
      </form>

      <Modal isOpen={!!selectedEntryForUpdate} onClose={closeUpdateModal} title="Edit comic">
        {selectedEntryForUpdate && (
          <UpdateComicToRoadmapForm
            entry={selectedEntryForUpdate}
            onCancel={() => setSelectedEntryForUpdate(null)}
          />
        )}
      </Modal>

      <DeleteRoadmapModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        roadmapId={roadmap.id}
      />

      <DeleteComicFromRoadmapModal
        entryId={selectedEntryForDelete}
        isOpen={!!selectedEntryForDelete}
        roadmapId={roadmap.id}
        onClose={() => setSelectedEntryForDelete(null)}
      />
    </FormPageLayout>
  );
};

export default ManageRoadmapForm;
