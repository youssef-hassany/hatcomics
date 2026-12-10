import {
  useEditor,
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { Heading } from "@tiptap/extension-heading";
import { TextAlign } from "@tiptap/extension-text-align";
import React, { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
  Type,
  Heading1,
  Heading2,
  ImageIcon,
  Link as LinkIcon,
  Link2Off,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronDown,
  X,
  MoreHorizontal,
  Languages,
} from "lucide-react";
import { DirectionExtension } from "@/lib/extensions";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onImageUpload?: (file: File) => Promise<string>;
}

// Custom React NodeView for Image with remove button overlay
const ImageWithRemove: React.FC<any> = (props) => {
  const { node, editor, getPos } = props;
  const src = node.attrs.src;
  const [showActions, setShowActions] = useState(false);

  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof getPos === "function") {
      const pos = getPos();
      if (typeof pos === "number") {
        editor
          .chain()
          .focus()
          .deleteRange({ from: pos, to: pos + node.nodeSize })
          .run();
      }
    }
  };

  return (
    <NodeViewWrapper className="relative group inline-block my-2">
      <img
        src={src}
        alt=""
        className="h-auto max-w-full cursor-pointer border-[3px] border-black"
        draggable={false}
        onClick={() => setShowActions(!showActions)}
      />

      {/* Desktop hover remove button */}
      <button
        type="button"
        onClick={handleRemove}
        className="absolute right-2 top-2 hidden cursor-pointer border-2 border-black bg-white p-1.5 text-red-600 opacity-0 shadow-[2px_2px_0_0_#000] transition-opacity hover:bg-red-600 hover:text-white focus-visible:opacity-100 group-hover:opacity-100 md:block"
        title="Remove image"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      {/* Mobile action overlay */}
      {showActions && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 md:hidden">
          <div className="flex gap-3 border-[3px] border-black bg-zinc-900 p-4 shadow-[4px_4px_0_0_#ea580c]">
            <button
              type="button"
              onClick={handleRemove}
              className="flex items-center gap-2 border-2 border-red-500 px-3 py-2 font-bold text-red-400 transition-colors hover:bg-red-600 hover:text-white"
            >
              <Trash2 className="w-4 h-4" />
              Remove
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowActions(false);
              }}
              className="flex items-center gap-2 border-2 border-zinc-500 px-3 py-2 font-bold text-zinc-100"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
};

const RichTextEditor: React.FC<Props> = ({
  value,
  onChange,
  placeholder = "Start typing...",
  onImageUpload,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImageNode, setSelectedImageNode] = useState<any>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [activeSection, setActiveSection] = useState<
    "format" | "align" | "media"
  >("format");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
      }),
      Heading.extend({
        renderHTML({ node, HTMLAttributes }) {
          const level = node.attrs.level;
          return [
            `h${level}`,
            {
              ...HTMLAttributes,
              class: `heading-${level}`,
            },
            0,
          ];
        },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      DirectionExtension,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-blue-600 hover:text-blue-800 underline cursor-pointer",
        },
        validate: (href) => /^https?:\/\//.test(href),
      }),
      Image.configure({
        inline: false,
        allowBase64: true,
        HTMLAttributes: {
          class: "max-w-full h-auto cursor-pointer border-[3px] border-black",
        },
      }).extend({
        addNodeView() {
          return ReactNodeViewRenderer(ImageWithRemove);
        },
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    onSelectionUpdate: ({ editor }) => {
      const { selection } = editor.state;
      const node = selection.$from.node();
      if (node?.type.name === "image") {
        setSelectedImageNode(node);
      } else {
        setSelectedImageNode(null);
      }
    },
    editorProps: {
      attributes: {
        class: `comic-prose comic-prose-paper text-lg text-zinc-900 focus:outline-none min-h-[260px] p-4 sm:p-5`,
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer?.files?.length) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith("image/")) {
            handleImageUpload(file);
            return true;
          }
        }
        return false;
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (items) {
          for (const item of items) {
            if (item.type.startsWith("image/")) {
              const file = item.getAsFile();
              if (file) {
                handleImageUpload(file);
                return true;
              }
            }
          }
        }
        return false;
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value, false);
    }
  }, [value, editor]);

  const handleImageUpload = async (file: File) => {
    if (!editor || !onImageUpload) return;

    try {
      setIsUploading(true);
      const imageUrl = await onImageUpload(file);
      editor.chain().focus().setImage({ src: imageUrl }).run();
    } catch (error) {
      console.error("Failed to upload image:", error);
      alert("Failed to upload image. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleImageUpload(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setShowMobileMenu(false);
  };

  const handleImageUrl = () => {
    const url = prompt("Enter image URL:");
    if (url && editor) {
      editor.chain().focus().setImage({ src: url }).run();
    }
    setShowMobileMenu(false);
  };

  const handleSetLink = () => {
    if (!editor) return;

    const { selection } = editor.state;
    const { from, to } = selection;

    // Check if there's selected text
    if (from === to) {
      alert("Please select some text first to create a link.");
      return;
    }

    const selectedText = editor.state.doc.textBetween(from, to);
    const currentUrl = editor.getAttributes("link").href || "";

    const url = prompt(`Enter URL for "${selectedText}":`, currentUrl);

    if (url === null) return; // User cancelled

    if (url === "") {
      // Remove link
      editor.chain().focus().unsetLink().run();
      return;
    }

    // Validate URL format
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      const fullUrl = `https://${url}`;
      if (confirm(`Use "${fullUrl}" as the URL?`)) {
        editor
          .chain()
          .focus()
          .extendMarkRange("link")
          .setLink({ href: fullUrl })
          .run();
      }
    } else {
      editor.chain().focus().setLink({ href: url }).run();
    }

    setShowMobileMenu(false);
  };

  const handleUnsetLink = () => {
    if (!editor) return;
    editor.chain().focus().unsetLink().run();
    setShowMobileMenu(false);
  };

  const deleteSelectedImage = () => {
    if (editor && selectedImageNode) {
      editor.chain().focus().deleteSelection().run();
      setSelectedImageNode(null);
    }
  };

  // Get current block direction
  const getCurrentDirection = () => {
    if (!editor) return null;
    const { selection } = editor.state;
    const { $from } = selection;
    return $from.node().attrs.dir || null;
  };

  if (!editor) {
    return null;
  }

  const ToolbarButton = ({
    onClick,
    isActive = false,
    children,
    title,
    disabled = false,
    className = "",
  }: {
    onClick: () => void;
    isActive?: boolean;
    children: React.ReactNode;
    title: string;
    disabled?: boolean;
    className?: string;
  }) => (
    <button
      type="button"
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      title={title}
      disabled={disabled}
      aria-label={title}
      aria-pressed={isActive}
      className={`p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300 motion-reduce:transition-none ${
        isActive
          ? "bg-yellow-300 text-black"
          : "text-zinc-200 hover:bg-zinc-800 hover:text-white"
      } cursor-pointer ${className}`}
    >
      {children}
    </button>
  );

  const MobileSectionButton = ({
    section,
    title,
    isActive,
  }: {
    section: "format" | "align" | "media";
    title: string;
    isActive: boolean;
  }) => (
    <button
      type="button"
      onClick={() => setActiveSection(section)}
      aria-pressed={isActive}
      className={`px-3 py-1.5 text-sm font-bold uppercase tracking-wider transition-colors ${
        isActive
          ? "bg-yellow-300 text-black"
          : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
      }`}
    >
      {title}
    </button>
  );

  const currentDirection = getCurrentDirection();

  const renderDesktopToolbar = () => (
    <div className="hidden md:flex items-center border-b-4 border-black bg-zinc-950 p-2 flex-wrap gap-1">
      {/* Direction Controls */}
      <ToolbarButton
        onClick={() => editor.chain().focus().setDirection("ltr").run()}
        isActive={currentDirection === "ltr"}
        title="Set LTR Direction"
        className="border-2 border-zinc-600"
      >
        <span className="text-xs font-mono">LTR</span>
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().setDirection("rtl").run()}
        isActive={currentDirection === "rtl"}
        title="Set RTL Direction"
        className="border-2 border-zinc-600"
      >
        <span className="text-xs font-mono">RTL</span>
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().setDirection(null).run()}
        isActive={currentDirection === null}
        title="Auto Direction"
        className="border-2 border-zinc-600"
      >
        <Languages className="w-4 h-4" />
      </ToolbarButton>

      <div className="mx-1 h-6 w-0.5 bg-zinc-700" aria-hidden="true" />

      {/* Text Formatting */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive("bold")}
        title="Bold"
      >
        <Bold className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive("italic")}
        title="Italic"
      >
        <Italic className="w-4 h-4" />
      </ToolbarButton>

      <div className="mx-1 h-6 w-0.5 bg-zinc-700" aria-hidden="true" />

      {/* Headings */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        isActive={editor.isActive("heading", { level: 1 })}
        title="Heading 1"
      >
        <Heading1 className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        isActive={editor.isActive("heading", { level: 2 })}
        title="Heading 2"
      >
        <Heading2 className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().setParagraph().run()}
        isActive={editor.isActive("paragraph")}
        title="Paragraph"
      >
        <Type className="w-4 h-4" />
      </ToolbarButton>

      <div className="mx-1 h-6 w-0.5 bg-zinc-700" aria-hidden="true" />

      {/* Text Alignment */}
      <ToolbarButton
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
        isActive={editor.isActive({ textAlign: "left" })}
        title="Align Left"
      >
        <AlignLeft className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
        isActive={editor.isActive({ textAlign: "center" })}
        title="Align Center"
      >
        <AlignCenter className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
        isActive={editor.isActive({ textAlign: "right" })}
        title="Align Right"
      >
        <AlignRight className="w-4 h-4" />
      </ToolbarButton>

      <div className="mx-1 h-6 w-0.5 bg-zinc-700" aria-hidden="true" />

      {/* Lists */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive("bulletList")}
        title="Bullet List"
      >
        <List className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive("orderedList")}
        title="Numbered List"
      >
        <ListOrdered className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        isActive={editor.isActive("blockquote")}
        title="Quote"
      >
        <Quote className="w-4 h-4" />
      </ToolbarButton>

      <div className="mx-1 h-6 w-0.5 bg-zinc-700" aria-hidden="true" />

      {/* Links */}
      <ToolbarButton
        onClick={handleSetLink}
        isActive={editor.isActive("link")}
        title="Add/Edit Link"
      >
        <LinkIcon className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={handleUnsetLink}
        title="Remove Link"
        disabled={!editor.isActive("link")}
      >
        <Link2Off className="w-4 h-4" />
      </ToolbarButton>

      <div className="mx-1 h-6 w-0.5 bg-zinc-700" aria-hidden="true" />

      {/* Media */}
      <ToolbarButton
        onClick={() => fileInputRef.current?.click()}
        title="Upload Image"
        disabled={isUploading || !onImageUpload}
      >
        <ImageIcon className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton onClick={handleImageUrl} title="Insert Image URL">
        <span className="text-xs">IMG</span>
      </ToolbarButton>

      {selectedImageNode && (
        <ToolbarButton
          onClick={deleteSelectedImage}
          title="Delete Selected Image"
        >
          <Trash2 className="w-4 h-4 text-red-500" />
        </ToolbarButton>
      )}

      <div className="mx-1 h-6 w-0.5 bg-zinc-700" aria-hidden="true" />

      {/* Undo/Redo */}
      <ToolbarButton
        onClick={() => editor.chain().focus().undo().run()}
        title="Undo"
      >
        <Undo className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        onClick={() => editor.chain().focus().redo().run()}
        title="Redo"
      >
        <Redo className="w-4 h-4" />
      </ToolbarButton>

      {isUploading && (
        <div className="flex items-center px-2 text-sm font-semibold text-yellow-300">
          Uploading...
        </div>
      )}
    </div>
  );

  const renderMobileToolbar = () => (
    <div className="md:hidden border-b-4 border-black bg-zinc-950">
      {/* Mobile Menu Toggle */}
      <div className="p-2 flex justify-between items-center">
        <div className="flex gap-2">
          <ToolbarButton
            onClick={() => editor.chain().focus().setDirection("ltr").run()}
            isActive={currentDirection === "ltr"}
            title="LTR"
            className="border-2 border-zinc-600"
          >
            <span className="text-xs font-mono">LTR</span>
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().setDirection("rtl").run()}
            isActive={currentDirection === "rtl"}
            title="RTL"
            className="border-2 border-zinc-600"
          >
            <span className="text-xs font-mono">RTL</span>
          </ToolbarButton>
        </div>

        <button
          type="button"
          onClick={() => setShowMobileMenu(!showMobileMenu)}
          aria-label="More formatting options"
          aria-expanded={showMobileMenu}
          className="flex items-center gap-1 border-2 border-zinc-600 px-3 py-1 text-zinc-200"
        >
          <MoreHorizontal className="w-4 h-4" />
          <ChevronDown
            className={`w-4 h-4 transition-transform ${
              showMobileMenu ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {/* Mobile Menu */}
      {showMobileMenu && (
        <div className="border-t-2 border-zinc-800 bg-zinc-900">
          {/* Section Tabs */}
          <div className="p-2 border-b-2 border-zinc-800">
            <div className="flex gap-1">
              <MobileSectionButton
                section="format"
                title="Format"
                isActive={activeSection === "format"}
              />
              <MobileSectionButton
                section="align"
                title="Align"
                isActive={activeSection === "align"}
              />
              <MobileSectionButton
                section="media"
                title="Media"
                isActive={activeSection === "media"}
              />
            </div>
          </div>

          {/* Section Content */}
          <div className="p-2">
            {activeSection === "format" && (
              <div className="flex flex-wrap gap-2">
                <ToolbarButton
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  isActive={editor.isActive("bold")}
                  title="Bold"
                >
                  <Bold className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  isActive={editor.isActive("italic")}
                  title="Italic"
                >
                  <Italic className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: 1 }).run()
                  }
                  isActive={editor.isActive("heading", { level: 1 })}
                  title="Heading 1"
                >
                  <Heading1 className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: 2 }).run()
                  }
                  isActive={editor.isActive("heading", { level: 2 })}
                  title="Heading 2"
                >
                  <Heading2 className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().toggleBulletList().run()
                  }
                  isActive={editor.isActive("bulletList")}
                  title="Bullet List"
                >
                  <List className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().toggleOrderedList().run()
                  }
                  isActive={editor.isActive("orderedList")}
                  title="Numbered List"
                >
                  <ListOrdered className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().toggleBlockquote().run()
                  }
                  isActive={editor.isActive("blockquote")}
                  title="Quote"
                >
                  <Quote className="w-4 h-4" />
                </ToolbarButton>
              </div>
            )}

            {activeSection === "align" && (
              <div className="flex flex-wrap gap-2">
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().setTextAlign("left").run()
                  }
                  isActive={editor.isActive({ textAlign: "left" })}
                  title="Align Left"
                >
                  <AlignLeft className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().setTextAlign("center").run()
                  }
                  isActive={editor.isActive({ textAlign: "center" })}
                  title="Align Center"
                >
                  <AlignCenter className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() =>
                    editor.chain().focus().setTextAlign("right").run()
                  }
                  isActive={editor.isActive({ textAlign: "right" })}
                  title="Align Right"
                >
                  <AlignRight className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() => editor.chain().focus().undo().run()}
                  title="Undo"
                >
                  <Undo className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  onClick={() => editor.chain().focus().redo().run()}
                  title="Redo"
                >
                  <Redo className="w-4 h-4" />
                </ToolbarButton>
              </div>
            )}

            {activeSection === "media" && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading || !onImageUpload}
                    className="flex items-center gap-2 border-2 border-zinc-500 px-3 py-2 font-bold text-zinc-100 transition-colors hover:border-yellow-300 hover:text-yellow-300 disabled:opacity-50"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Upload Image
                  </button>
                  <button
                    type="button"
                    onClick={handleImageUrl}
                    className="flex items-center gap-2 border-2 border-zinc-500 px-3 py-2 font-bold text-zinc-100 transition-colors hover:border-yellow-300 hover:text-yellow-300 disabled:opacity-50"
                  >
                    <span className="text-xs">IMG</span>
                    Image URL
                  </button>
                </div>

                {/* Link Controls */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSetLink}
                    className={`flex items-center gap-2 border-2 px-3 py-2 font-bold transition-colors ${
                      editor.isActive("link")
                        ? "border-black bg-yellow-300 text-black"
                        : "border-zinc-500 text-zinc-100 hover:border-yellow-300 hover:text-yellow-300"
                    }`}
                  >
                    <LinkIcon className="w-4 h-4" />
                    {editor.isActive("link") ? "Edit Link" : "Add Link"}
                  </button>
                  {editor.isActive("link") && (
                    <button
                      type="button"
                      onClick={handleUnsetLink}
                      className="flex items-center gap-2 border-2 border-red-500 px-3 py-2 font-bold text-red-400 transition-colors hover:bg-red-600 hover:text-white"
                    >
                      <Link2Off className="w-4 h-4" />
                      Remove Link
                    </button>
                  )}
                </div>

                {selectedImageNode && (
                  <button
                    type="button"
                    onClick={deleteSelectedImage}
                    className="flex items-center gap-2 border-2 border-red-500 px-3 py-2 font-bold text-red-400 transition-colors hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Selected
                  </button>
                )}

                {isUploading && (
                  <div className="flex items-center gap-2 text-sm font-semibold text-yellow-300">
                    <div className="h-4 w-4 animate-spin border-2 border-yellow-300 border-t-transparent"></div>
                    Uploading...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="overflow-hidden border-4 border-black bg-white shadow-[4px_4px_0_0_#ea580c] transition-shadow focus-within:shadow-[6px_6px_0_0_#facc15] motion-reduce:transition-none">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {renderDesktopToolbar()}
      {renderMobileToolbar()}

      <div className="relative">
        <EditorContent editor={editor} className="rich-text-editor" />
        {(!value || value === "") && (
          <div className="pointer-events-none absolute left-4 top-5 text-lg text-zinc-500 sm:left-5 sm:top-6">
            {placeholder}
          </div>
        )}
      </div>

      <div className="border-t-2 border-zinc-200 bg-zinc-100 px-4 py-2 text-sm text-zinc-600">
        <strong className="text-zinc-900">Tip:</strong> select text, then use
        the link button to turn it into a link. LTR/RTL sets each
        paragraph&apos;s direction.
      </div>
    </div>
  );
};

export default RichTextEditor;
