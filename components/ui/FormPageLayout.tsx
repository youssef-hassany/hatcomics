import React from "react";
import { LucideProps } from "lucide-react";
import PageHeader from "./PageHeader";
import { HalftoneSection } from "@/components/ui/comic";

interface Props {
  Icon: React.ForwardRefExoticComponent<
    Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>
  >;
  title: string;
  description: string;
  /** Header button, e.g. Drafts or Cancel. */
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

/** Page frame for create/edit forms: page header plus a narrow ink section. */
const FormPageLayout = ({ Icon, title, description, headerAction, children }: Props) => (
  <div className="min-h-screen bg-[#101014]">
    <PageHeader
      Icon={Icon}
      title={title}
      description={description}
      action={headerAction}
      width="4xl"
    />
    <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-4">
      {children}
    </HalftoneSection>
  </div>
);

/** Bottom row of form buttons, separated by a dashed rule. */
export const FormActions = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={`flex flex-col-reverse gap-4 border-t-2 border-dashed border-zinc-700 pt-6 sm:flex-row sm:justify-end ${className}`}
  >
    {children}
  </div>
);

export default FormPageLayout;
