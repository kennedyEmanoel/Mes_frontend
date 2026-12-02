import { NextRequest } from "next/server";
import { fetchHomeSummary } from "../../../lib/api";
import { withAuth } from "../../../lib/session";

export async function GET(request: NextRequest) {
  return withAuth((token) => fetchHomeSummary(request.nextUrl.search, token));
}
