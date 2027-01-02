import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MAX_IMAGE_MB } from "@/constants/media";

export interface PickedImage {
  file: File;
  /** Local address, for showing it before it's uploaded. */
  url: string;
}

/** Images chosen for a form, up to `max`. Says why when one is left out. */
export function useImagePicker(max: number) {
  const [images, setImages] = useState<PickedImage[]>([]);

  // Frees the previews when the form goes away
  const current = useRef(images);
  useEffect(() => {
    current.current = images;
  }, [images]);
  useEffect(() => () => current.current.forEach(({ url }) => URL.revokeObjectURL(url)), []);

  const add = (files: File[]) => {
    const usable = files.filter(
      (file) => file.type.startsWith("image/") && file.size <= MAX_IMAGE_MB * 1024 * 1024,
    );
    const fitting = usable.slice(0, Math.max(0, max - images.length));
    if (usable.length < files.length) {
      toast.error(`Only images up to ${MAX_IMAGE_MB} MB can be added.`);
    } else if (fitting.length < usable.length) {
      toast.error(max > 0 ? `There's only room for ${max - images.length} more.` : "There's no room for more images.");
    }
    setImages([...images, ...fitting.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };

  const remove = (url: string) => {
    URL.revokeObjectURL(url);
    setImages(images.filter((image) => image.url !== url));
  };

  const clear = () => {
    images.forEach(({ url }) => URL.revokeObjectURL(url));
    setImages([]);
  };

  return { images, add, remove, clear };
}
