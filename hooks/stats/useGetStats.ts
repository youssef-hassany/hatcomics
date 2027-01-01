import { useQuery } from "@tanstack/react-query";

interface Stats {
  usersNum: number;
  reviewsNum: number;
  postsNum: number;
  joinedToday: number;
  joinedYesterday: number;
}

/** Midnight on this person's clock, `daysAgo` days back. */
const startOfDay = (daysAgo: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo).toISOString();
};

const fetchStats = async () => {
  try {
    const response = await fetch(`/api/stats?today=${startOfDay(0)}&yesterday=${startOfDay(1)}`);
    const data = await response.json();
    return data.data as Stats;
  } catch (error) {
    console.error(error);
  }
};

export const useGetStats = () => {
  return useQuery({
    queryKey: ["stats"],
    queryFn: fetchStats,
  });
};
