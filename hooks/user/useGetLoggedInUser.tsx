import { User } from "@/types/User";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";

const fetchCurrentUser = async () => {
  try {
    const response = await fetch("/api/user/me");
    const data = await response.json();
    return data.user as User;
  } catch (error) {
    console.error(error);
  }
};

export const useGetLoggedInUser = () => {
  const { userId } = useAuth();

  return useQuery({
    // Per account: with one shared key, the last user (and their staff tools)
    // stayed on screen after signing out or switching accounts.
    queryKey: ["me", userId],
    queryFn: fetchCurrentUser,
    enabled: !!userId,
  });
};
