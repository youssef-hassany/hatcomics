"use client";

import React, { useEffect, useState } from "react";
import { Copy, Download, Share2 } from "lucide-react";
import { toast } from "sonner";
import { FacebookIcon, XIcon, facebookPostUrl, openSharePopup, xPostUrl } from "@/components/common/ShareButton";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { FormMessage, Skeleton } from "@/components/ui/comic";

interface Props {
  /** The tall picture, e.g. "/og/stats/peter?from=2026-01&shape=tall&v=…". */
  image: string;
  /** The page people land on from a shared link. */
  path: string;
  /** Text a post starts with. */
  text: string;
  filename: string;
}

/** "Share" button that shows the stats as one picture to save, send or post. */
const ShareStats = ({ image, path, text, filename }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  // Loaded before anyone taps Share: browsers only open the share sheet right after a tap
  const [picture, setPicture] = useState<{ image: string; file: File; src: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    let src: string | undefined;
    setFailed(false);
    fetch(image, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const file = new File([await response.blob()], filename, { type: "image/jpeg" });
        if (controller.signal.aborted) return;
        src = URL.createObjectURL(file);
        setPicture({ image, file, src });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Couldn't load the stats picture:", error);
        setFailed(true);
      });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
      setPicture(null);
    };
  }, [isOpen, image, filename]);

  const url = () => `${window.location.origin}${path}`;
  const canSendPicture = !!picture && !!navigator.canShare?.({ files: [picture.file] });

  const sendPicture = async () => {
    if (!picture) return;
    try {
      await navigator.share({ files: [picture.file], text: `${text} ${url()}` });
    } catch (error) {
      // Closing the share sheet rejects with AbortError: that's not a failure.
      if ((error as Error)?.name === "AbortError") return;
      console.error(error);
      toast.error("Couldn't open sharing. Download the picture instead.");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url());
      toast.success("Link copied");
    } catch (error) {
      console.error(error);
      toast.error("Couldn't copy the link. Copy it from the address bar.");
    }
  };

  return (
    <>
      <Button type="button" onClick={() => setIsOpen(true)} shadow="light">
        <Share2 className="h-5 w-5" aria-hidden="true" />
        Share
      </Button>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Share these stats">
        {isOpen && (
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_15rem]">
            {failed ? (
              <FormMessage tone="error">Couldn&apos;t make the picture. Close this and try again.</FormMessage>
            ) : picture ? (
              <img
                src={picture.src}
                alt={`Picture of the stats: ${text}`}
                className="mx-auto max-h-[60vh] w-auto border-2 border-zinc-700"
              />
            ) : (
              <Skeleton className="mx-auto aspect-[4/5] w-full max-w-sm" />
            )}

            <div className="flex flex-col gap-4">
              {canSendPicture && (
                <Button type="button" onClick={sendPicture} shadow="light">
                  <Share2 className="h-5 w-5" aria-hidden="true" />
                  Send picture
                </Button>
              )}
              {picture && (
                <a
                  href={picture.src}
                  download={filename}
                  className="inline-flex items-center justify-center gap-2 border-4 border-black bg-yellow-300 px-4 py-2 text-lg font-bold text-black shadow-[3px_3px_0_0_#f4f4f5] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
                >
                  <Download className="h-5 w-5" aria-hidden="true" />
                  Download picture
                </a>
              )}
              <Button type="button" variant="secondary" onClick={() => openSharePopup(xPostUrl(text, url()))}>
                <XIcon />
                Post on X
              </Button>
              <Button type="button" variant="secondary" onClick={() => openSharePopup(facebookPostUrl(url()))}>
                <FacebookIcon />
                Post on Facebook
              </Button>
              <Button type="button" variant="secondary" onClick={copyLink}>
                <Copy className="h-5 w-5" aria-hidden="true" />
                Copy link
              </Button>
              <p className="text-sm font-medium text-zinc-400">
                Posts on X and Facebook link to this page and show a smaller picture of the stats. To post the full
                picture, download it and attach it.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};

export default ShareStats;
