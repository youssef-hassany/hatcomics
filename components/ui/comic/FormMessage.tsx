import type { ReactNode } from "react";
import { cn } from "./utils";

type Props = {
  tone?: "error" | "success" | "info";
  id?: string;
  className?: string;
  children: ReactNode;
};

const tones = {
  error: "bg-red-600 text-white",
  success: "bg-lime-300 text-black",
  info: "bg-white text-black",
};

/**
 * Small ink-bordered tag for form feedback. Errors say what to fix,
 * e.g. "Add a title before posting."
 */
export function FormMessage({ tone = "info", id, className, children }: Props) {
  return (
    <p
      id={id}
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "w-fit border-2 border-black px-3 py-1 text-base font-semibold",
        tones[tone],
        className
      )}
    >
      {children}
    </p>
  );
}
