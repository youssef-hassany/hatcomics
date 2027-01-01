"use client";

import { ContentType } from "@/types/Common";
import { Share2, Copy, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import IconButton from "@/components/ui/IconButton";

interface ShareButtonProps {
  contentTitle: string;
  url?: string;
  contentPublisher: string;
  contentType: ContentType | "comic";
  showText?: boolean;
  /** Override the generated share title / text (e.g. a review with its star rating). */
  title?: string;
  text?: string;
}

export const XIcon = () => (
  <svg className="h-4 w-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
  </svg>
);

export const FacebookIcon = () => (
  <svg className="h-4 w-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

/** Pages that start a post with this text and link filled in. */
export const xPostUrl = (text: string, url: string) =>
  `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
export const facebookPostUrl = (url: string) =>
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
export const openSharePopup = (href: string) => window.open(href, "_blank", "width=550,height=420");

/** Share menu: native share, copy link, X (Twitter) and Facebook. */
const ShareButton = ({
  contentTitle,
  url = typeof window !== "undefined" ? window.location.href : "",
  contentPublisher,
  contentType,
  showText = true,
  title,
  text,
}: ShareButtonProps) => {
  const [copied, setCopied] = useState(false);

  const shareTitle = title ?? `Check out this ${contentType}: ${contentTitle}`;
  const shareText =
    text ??
    `Discover this amazing ${contentType} "${contentTitle}" by ${contentPublisher} on HatComics!`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Couldn't copy the link. Copy it from the address bar.");
      console.error("Failed to copy:", error);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url });
      } catch (error) {
        // Closing the share sheet rejects with AbortError: that's not a failure.
        if ((error as Error)?.name !== "AbortError") console.error(error);
      }
    } else {
      // Fallback to copy URL
      handleCopyLink();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          label={copied ? "Link copied" : "Share"}
          text={showText ? (copied ? "Copied!" : "Share") : undefined}
          onClick={(e) => e.stopPropagation()}
        >
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={handleNativeShare}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Share…
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleCopyLink}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copy link
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => openSharePopup(xPostUrl(shareText, url))}
        >
          <XIcon />
          Share on X (Twitter)
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => openSharePopup(facebookPostUrl(url))}
        >
          <FacebookIcon />
          Share on Facebook
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ShareButton;
