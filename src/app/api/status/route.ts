import { friendly, json } from "@/lib/server/http";
import { getStatuses } from "@/lib/server/preferences";

/** GET /api/status → who has finished. No answers, ever. */
export const GET = friendly(async () => json({ statuses: await getStatuses() }));
