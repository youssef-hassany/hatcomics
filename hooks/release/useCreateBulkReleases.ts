import { useMutation, useQueryClient } from "@tanstack/react-query";

interface Params {
  comicId: string;
  releaseType: string; // narrow to your ReleaseType enum values
  start: number;
  end: number;
  titleTemplate?: string; // "{n}" is replaced by the number, e.g. "Issue #{n}"
  skipExisting?: boolean; // server defaults to true
}

interface BulkResult {
  created: number;
  skipped: string[];
}

const createBulkReleases = async ({
  comicId,
  ...body
}: Params): Promise<BulkResult> => {
  try {
    const response = await fetch(`/api/comics/${comicId}/release/bulk`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message ?? `HTTP error! status: ${response.status}`,
      );
    }

    return data.data as BulkResult;
  } catch (error) {
    console.error("Failed to create releases:", error);
    throw error;
  }
};

export const useCreateBulkReleases = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["create-bulk-releases"],
    mutationFn: (params: Params) => createBulkReleases(params),
    onSettled: (_data, _error, variables) =>
      queryClient.invalidateQueries({
        queryKey: ["release", variables.comicId],
      }),
  });
};
