import { ListPreviewType } from "@/types/List";
import { useInfiniteQuery } from "@tanstack/react-query";

interface ListsResponse {
  status: string;
  data: ListPreviewType[];
  hasNextPage: boolean;
  currentPage: number;
  totalPages: number;
}

const getLists = async ({
  pageParam = 1,
  filter,
  type,
}: {
  pageParam?: number;
  filter: string;
  type?: "flat" | "numbered";
}): Promise<ListsResponse> => {
  try {
    const params = new URLSearchParams({
      page: pageParam.toString(),
      ...(filter && { filter }),
      ...(type && { type }),
    });

    const response = await fetch(`/api/list?${params}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch lists");
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(error);
    throw error;
  }
};

/** type: only "flat" or only "numbered" lists; both when omitted. */
export const useGetAllLists = (filter: string, type?: "flat" | "numbered") => {
  return useInfiniteQuery({
    // ["lists", ...] so existing invalidations of ["lists"] still cover it
    queryKey: ["lists", filter, type ?? "all"],
    queryFn: ({ pageParam = 1 }) => getLists({ pageParam, filter, type }),
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage ? lastPage.currentPage + 1 : undefined,
    initialPageParam: 1,
  });
};
