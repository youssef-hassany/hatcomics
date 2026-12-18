import { LucideProps } from "lucide-react";
import React from "react";
import { HalftoneSection, SectionHeading } from "@/components/ui/comic";

interface Props {
  title: string;
  description: string;
  Icon: React.ForwardRefExoticComponent<
    Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>
  >;
  /** Optional right-hand slot, e.g. a primary action button. */
  action?: React.ReactNode;
  /** Match the page body's width (default 7xl). */
  width?: "4xl" | "5xl" | "6xl" | "7xl";
  /** Shown under the title row, e.g. page tabs. */
  children?: React.ReactNode;
}

/** Splash-panel page title: halftone ink band, comic lettering, icon sticker. */
const PageHeader = ({ Icon, description, title, action, width = "7xl", children }: Props) => {
  return (
    <HalftoneSection variant="ink" width={width} className="py-10 pt-16 md:pt-10 lg:py-14">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-4">
          <div className="mt-1 hidden h-14 w-14 shrink-0 -rotate-3 items-center justify-center border-4 border-black bg-yellow-300 text-black shadow-[4px_4px_0_0_#ea580c] sm:flex">
            <Icon className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
          </div>
          <SectionHeading as="h1" size="md" subtitle={description}>
            {title}
          </SectionHeading>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </HalftoneSection>
  );
};

export default PageHeader;
