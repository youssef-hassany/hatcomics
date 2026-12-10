import { display } from "./fonts";
import { burstPolygon, cn } from "./utils";

type Props = {
  children: React.ReactNode;
  size?: number;
  tone?: "yellow" | "orange" | "red";
  rotate?: number;
  className?: string;
};

const tones = { yellow: "bg-yellow-300 text-black", orange: "bg-orange-500 text-black", red: "bg-red-500 text-white" };
const clip = burstPolygon(14);

/**
 * Starburst sticker for "New!", "Free!", "Staff pick!" callouts.
 * Position it with className, e.g. "absolute -top-2 right-2".
 * Keep the text to two short lines.
 */
export function Starburst({ children, size = 112, tone = "yellow", rotate = 12, className }: Props) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none", className)}
      style={{ width: size, height: size, transform: `rotate(${rotate}deg)` }}
    >
      <div className="relative w-full h-full">
        <div className="absolute inset-0 bg-black" style={{ clipPath: clip }} />
        <div
          className={cn(
            display.className,
            "absolute inset-[5px] flex items-center justify-center text-center text-2xl leading-[0.9]",
            tones[tone]
          )}
          style={{ clipPath: clip }}
        >
          <span>{children}</span>
        </div>
      </div>
    </div>
  );
}
