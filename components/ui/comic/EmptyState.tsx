import type { ReactNode } from "react";
import { display } from "./fonts";
import { SpeechBubble } from "./SpeechBubble";
import { cn } from "./utils";

type Props = {
  title: string;
  description: string;
  /** Optional icon shown at the top of the bubble, e.g. <List />. */
  icon?: ReactNode;
  /** Usually a <ComicButton> that fixes the emptiness, e.g. "Write your first post". */
  action?: ReactNode;
  className?: string;
};

/** For empty lists and "no results". Say what's missing and what to do next. */
export function EmptyState({ title, description, icon, action, className }: Props) {
  return (
    <div className={cn("flex flex-col items-center text-center gap-10 py-10", className)}>
      <SpeechBubble tail="center" className="max-w-md">
        {icon && (
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-black text-yellow-300 [&>svg]:h-6 [&>svg]:w-6">
            {icon}
          </div>
        )}
        <h3 className={`${display.className} text-3xl tracking-wide mb-1`}>{title}</h3>
        <p className="text-lg font-medium">{description}</p>
      </SpeechBubble>
      {action}
    </div>
  );
}
