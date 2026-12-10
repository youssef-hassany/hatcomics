import { memo } from "react";
import { Check } from "lucide-react";
import { ComicChip } from "@/components/ui/comic";
import { Button } from "@/components/ui/button";

type FilterType = "all" | "activity" | "announcement";

type NotificationFiltersProps = {
  filter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  totalCount: number;
  unreadCount: number;
  onMarkAllAsRead: () => void;
  isMarkingAllAsRead: boolean;
};

const filters: { value: FilterType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "activity", label: "For you" },
  { value: "announcement", label: "Following" },
];

function NotificationFilters({
  filter,
  onFilterChange,
  totalCount,
  unreadCount,
  onMarkAllAsRead,
  isMarkingAllAsRead,
}: NotificationFiltersProps) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter notifications">
        {filters.map(({ value, label }) => (
          <ComicChip key={value} active={filter === value} onClick={() => onFilterChange(value)}>
            {label}
            {value === "all" && totalCount > 0 && ` (${totalCount})`}
          </ComicChip>
        ))}
      </div>

      {unreadCount > 0 && (
        <Button
          type="button"
          variant="secondary"
          onClick={onMarkAllAsRead}
          isLoading={isMarkingAllAsRead}
        >
          {!isMarkingAllAsRead && <Check className="h-4 w-4" aria-hidden="true" />}
          Mark {unreadCount} as read
        </Button>
      )}
    </div>
  );
}

export default memo(NotificationFilters);
