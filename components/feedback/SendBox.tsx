"use client";

import React from "react";
import { useAuth } from "@clerk/nextjs";
import { ComicButton, display } from "@/components/ui/comic";

interface Props {
  title: string;
  /** Shown to signed-out visitors instead of the form. */
  signedOutText: string;
  /** Once sent, a thank-you takes the form's place. */
  sent: boolean;
  sentText: string;
  onSendAnother: () => void;
  children: React.ReactNode;
}

/** The panel around the feedback and suggestion forms: sign-in hint, form, then a thank-you. */
const SendBox = ({ title, signedOutText, sent, sentText, onSendAnother, children }: Props) => {
  const { isLoaded, userId } = useAuth();

  return (
    <section className="border-4 border-zinc-100 bg-zinc-900 p-5 shadow-[8px_8px_0_0_#ea580c] sm:p-7">
      <h2 className={`${display.className} mb-6 text-3xl tracking-wide text-yellow-300`}>
        {sent ? "Thank you!" : title}
      </h2>

      {isLoaded && !userId ? (
        <>
          <p className="mb-6 text-lg text-zinc-200">{signedOutText}</p>
          <div className="flex flex-wrap gap-4">
            <ComicButton size="sm" href="/sign-in">
              Sign in
            </ComicButton>
            <ComicButton size="sm" variant="outline" href="/sign-up">
              Join free
            </ComicButton>
          </div>
        </>
      ) : sent ? (
        <div role="status">
          <p className="mb-6 text-lg text-zinc-200">{sentText}</p>
          <ComicButton size="sm" variant="outline" onClick={onSendAnother}>
            Send another
          </ComicButton>
        </div>
      ) : (
        children
      )}
    </section>
  );
};

export default SendBox;
