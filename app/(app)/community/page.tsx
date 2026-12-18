import React from "react";
import { Users } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { HalftoneSection } from "@/components/ui/comic";
import CommunityDirectory from "@/components/community/CommunityDirectory";
import { sectionMetadata } from "@/lib/seo";

export const metadata = sectionMetadata("community");

const CommunityPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Users}
        title="Community"
        description="The stores, creators, translators and pages that keep the Arab comics scene going."
      />

      <HalftoneSection variant="ink" width="7xl" className="pb-16 pt-6">
        <CommunityDirectory />
      </HalftoneSection>
    </div>
  );
};

export default CommunityPage;
