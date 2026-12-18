import React, { useState } from "react";
import { Modal } from "../ui/modal";
import { Button } from "../ui/button";
import { Coffee, HelpCircle, Map, NewspaperIcon, Star } from "lucide-react";
import { display } from "@/components/ui/comic";

const ways = [
  { Icon: Star, label: "Write a review", points: 2 },
  { Icon: Coffee, label: "Share a book club thought", points: 5 },
  { Icon: NewspaperIcon, label: "Publish a post", points: 5 },
  // Awarded when the roadmap is posted, not when the draft is created.
  { Icon: Map, label: "Post a roadmap", points: 10 },
];

/** Floating help button that explains how points are earned. */
const PointsInfoIcon = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        aria-label="How to earn points"
        title="How to earn points"
        className="fixed bottom-28 right-6 z-30 md:bottom-6 flex h-14 w-14 items-center justify-center border-4 border-black bg-yellow-300 text-black shadow-[4px_4px_0_0_#ea580c] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 motion-reduce:transition-none"
      >
        <HelpCircle className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
      </button>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="How to earn points"
      >
        <p className="mb-6 text-lg font-medium text-zinc-300">
          Points move you up the ranks. Here&apos;s how to get them:
        </p>

        <ul className="mb-8 space-y-4">
          {ways.map(({ Icon, label, points }) => (
            <li
              key={label}
              className="flex items-center justify-between gap-4 border-[3px] border-zinc-700 bg-zinc-950 p-4"
            >
              <span className="flex items-center gap-3 text-lg font-bold text-zinc-100">
                <Icon className="h-5 w-5 text-orange-500" aria-hidden="true" />
                {label}
              </span>
              <span
                className={`${display.className} shrink-0 border-2 border-black bg-yellow-300 px-3 py-0.5 text-xl tracking-wide text-black`}
              >
                +{points} pts
              </span>
            </li>
          ))}
        </ul>

        <div className="flex justify-end">
          <Button type="button" onClick={() => setIsModalOpen(false)} shadow="light">
            Got it!
          </Button>
        </div>
      </Modal>
    </>
  );
};

export default PointsInfoIcon;
