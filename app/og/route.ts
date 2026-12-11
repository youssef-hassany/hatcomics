import { siteCardResponse } from "@/lib/og/site";

// The site-wide share card (landing page, and pages without their own).
export async function GET() {
  return siteCardResponse();
}
