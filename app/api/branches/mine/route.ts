import { fetchMyBranches } from "../../../lib/api";
import { withAuth } from "../../../lib/session";

export async function GET() {
  return withAuth((token) => fetchMyBranches(token));
}
