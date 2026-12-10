import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Plus, X, Image as ImageIcon } from "lucide-react";
import { Textarea } from "@/components/ui/Textarea";
import IconButton from "@/components/ui/IconButton";
import { display } from "@/components/ui/comic";

interface ThreadBlock {
  id: string;
  text: string;
  imageFile?: File;
  imageUrl?: string;
  previewUrl?: string;
}

interface ThreadBuilderProps {
  onContentChange: (htmlContent: string) => void;
}

const ThreadBuilder: React.FC<ThreadBuilderProps> = ({ onContentChange }) => {
  const [blocks, setBlocks] = useState<ThreadBlock[]>([{ id: "1", text: "" }]);
  const [uploadingBlocks, setUploadingBlocks] = useState<Set<string>>(
    new Set()
  );

  const addBlock = () => {
    const newBlock: ThreadBlock = {
      id: Date.now().toString(),
      text: "",
    };
    const updatedBlocks = [...blocks, newBlock];
    setBlocks(updatedBlocks);
    generateHtmlContent(updatedBlocks);
  };

  const uploadImage = async (blockId: string, file: File) => {
    setUploadingBlocks((prev) => new Set(prev).add(blockId));

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload/posts", {
        method: "POST",
        body: formData,
      });

      const { fileUrl } = await response.json();

      const updatedBlocks = blocks.map((block) =>
        block.id === blockId
          ? { ...block, imageUrl: fileUrl, imageFile: file }
          : block
      );

      setBlocks(updatedBlocks);
      generateHtmlContent(updatedBlocks);
    } catch (error) {
      console.error("Error uploading image:", error);
    } finally {
      setUploadingBlocks((prev) => {
        const newSet = new Set(prev);
        newSet.delete(blockId);
        return newSet;
      });
    }
  };

  const handleFileChange = (blockId: string, file: File) => {
    // Create preview URL
    const previewUrl = URL.createObjectURL(file);

    const updatedBlocks = blocks.map((block) =>
      block.id === blockId ? { ...block, imageFile: file, previewUrl } : block
    );

    setBlocks(updatedBlocks);

    // Upload the image
    uploadImage(blockId, file);
  };

  const updateTextBlock = (blockId: string, text: string) => {
    const updatedBlocks = blocks.map((block) =>
      block.id === blockId ? { ...block, text } : block
    );
    setBlocks(updatedBlocks);
    generateHtmlContent(updatedBlocks);
  };

  const removeImage = (blockId: string) => {
    const updatedBlocks = blocks.map((block) => {
      if (block.id === blockId) {
        // Revoke preview URL to prevent memory leaks
        if (block.previewUrl) {
          URL.revokeObjectURL(block.previewUrl);
        }
        return {
          ...block,
          imageFile: undefined,
          imageUrl: undefined,
          previewUrl: undefined,
        };
      }
      return block;
    });

    setBlocks(updatedBlocks);
    generateHtmlContent(updatedBlocks);
  };

  const removeBlock = (blockId: string) => {
    if (blocks.length === 1) return; // Don't remove the last block

    // Revoke preview URL before removing
    const blockToRemove = blocks.find((block) => block.id === blockId);
    if (blockToRemove?.previewUrl) {
      URL.revokeObjectURL(blockToRemove.previewUrl);
    }

    const updatedBlocks = blocks.filter((block) => block.id !== blockId);
    setBlocks(updatedBlocks);
    generateHtmlContent(updatedBlocks);
  };

  const generateHtmlContent = (currentBlocks: ThreadBlock[]) => {
    const htmlContent = currentBlocks
      .filter((block) => block.text.trim() !== "" || block.imageUrl)
      .map((block) => {
        let html = "";

        if (block.text.trim() !== "") {
          html += `<p>${block.text.trim()}</p>`;
        }

        if (block.imageUrl) {
          html += `<img src="${block.imageUrl}" alt="Thread image" />`;
        }

        html += `<br />`;

        return html;
      })
      .join("");

    onContentChange(htmlContent);
  };

  return (
    <div className="space-y-5">
      {blocks.map((block, index) => (
        <ThreadBlockComponent
          key={block.id}
          block={block}
          index={index}
          totalBlocks={blocks.length}
          onTextChange={(text) => updateTextBlock(block.id, text)}
          onFileChange={(file) => handleFileChange(block.id, file)}
          onRemoveImage={() => removeImage(block.id)}
          onRemoveBlock={() => removeBlock(block.id)}
          isUploading={uploadingBlocks.has(block.id)}
        />
      ))}

      {/* Add another part */}
      <div className="flex justify-center pt-2">
        <Button type="button" variant="secondary" onClick={addBlock}>
          <Plus className="h-5 w-5" aria-hidden="true" />
          Add another part
        </Button>
      </div>
    </div>
  );
};

interface ThreadBlockComponentProps {
  block: ThreadBlock;
  index: number;
  totalBlocks: number;
  onTextChange: (text: string) => void;
  onFileChange: (file: File) => void;
  onRemoveImage: () => void;
  onRemoveBlock: () => void;
  isUploading: boolean;
}

const ThreadBlockComponent: React.FC<ThreadBlockComponentProps> = ({
  block,
  index,
  totalBlocks,
  onTextChange,
  onFileChange,
  onRemoveImage,
  onRemoveBlock,
  isUploading,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileChange(file);
    }
  };

  const getImageSrc = () => {
    if (block.imageUrl) return block.imageUrl;
    if (block.previewUrl) return block.previewUrl;
    return null;
  };

  const imageSrc = getImageSrc();

  return (
    <div className="border-[3px] border-zinc-700 bg-zinc-900 p-4">
      {/* Part number and remove button */}
      <div className="mb-3 flex items-center justify-between">
        <span className={`${display.className} text-xl tracking-wide text-yellow-300`}>
          Part {index + 1}
        </span>

        {totalBlocks > 1 && (
          <IconButton
            label={`Remove part ${index + 1}`}
            onClick={onRemoveBlock}
            className="h-8 min-w-8 text-zinc-300 hover:text-red-400"
          >
            <X className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      {/* Text */}
      <Textarea
        aria-label={`Part ${index + 1} text`}
        value={block.text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="What's happening?"
        minRows={3}
        className="min-h-[90px]"
      />

      {/* Image */}
      {(imageSrc || isUploading) && (
        <div className="mt-4">
          {isUploading ? (
            <div className="flex items-center justify-center gap-3 border-2 border-dashed border-zinc-600 p-8 text-sm font-semibold text-yellow-300">
              <div className="h-5 w-5 animate-spin border-2 border-yellow-300 border-t-transparent" />
              Uploading…
            </div>
          ) : (
            <div className="relative w-fit">
              <img
                src={imageSrc!}
                alt={`Image for part ${index + 1}`}
                className="h-auto max-h-48 max-w-full border-[3px] border-black object-cover"
              />
              <button
                type="button"
                onClick={onRemoveImage}
                aria-label="Remove image"
                className="absolute -right-3 -top-3 border-2 border-black bg-red-600 p-1 text-white shadow-[2px_2px_0_0_#000] focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
              >
                <X className="h-4 w-4" strokeWidth={3} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add image */}
      {!imageSrc && !isUploading && (
        <div className="mt-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-0.5 text-base"
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            Add image
          </Button>
        </div>
      )}
    </div>
  );
};

export default ThreadBuilder;
