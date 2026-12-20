import { redirect } from "next/navigation";

/** Stats moved to the dashboard. Kept so old links still work. */
export default function StatsPage() {
  redirect("/dashboard");
}
