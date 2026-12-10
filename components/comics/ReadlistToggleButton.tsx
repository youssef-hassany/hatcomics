import { useReadlistToggle } from "@/hooks/readlist/useReadListToggle";
import { Library } from "lucide-react";
import ComponentProtector from "../common/ComponentProtector";
import { useState } from "react";
import { toast } from "sonner";
import { ComicButton } from "@/components/ui/comic";

interface ReadlistToggleButtonProps {
  userId: string;
  comicId: string;
  isInReadlist: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const ReadlistToggleButton = ({
  userId,
  comicId,
  isInReadlist,
  disabled = false,
  size = "md",
  className = "",
}: ReadlistToggleButtonProps) => {
  const { mutateAsync: toggleReadList } = useReadlistToggle();
  const [isComicInReadlist, setIsComicInReadlist] = useState(isInReadlist);

  const handleToggle = async () => {
    try {
      setIsComicInReadlist((prev) => !prev);

      await toggleReadList({
        userId,
        comicId,
        isInReadlist: isComicInReadlist,
      });

      toast.success(
        !isComicInReadlist
          ? "Added to your readlist"
          : "Removed from your readlist",
      );
    } catch (error) {
      setIsComicInReadlist((prev) => !prev);
      toast.error("Couldn't update your readlist. Try again.");
      console.error(error);
    }
  };

  return (
    <ComponentProtector>
      <ComicButton
        size={size}
        variant={isComicInReadlist ? "ink" : "primary"}
        shadow={isComicInReadlist ? "orange" : "light"}
        onClick={handleToggle}
        disabled={disabled}
        aria-pressed={isComicInReadlist}
        className={className}
      >
        <Library
          className={`h-5 w-5 ${isComicInReadlist ? "fill-current" : ""}`}
          aria-hidden="true"
        />
        {isComicInReadlist ? "Remove from readlist" : "Add to readlist"}
      </ComicButton>
    </ComponentProtector>
  );
};
