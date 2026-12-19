import { NextRequest, NextResponse } from "next/server";
import { getNewsData, refreshNewsFeed } from "@/lib/daily-news-service";

export const dynamic = "force-dynamic";

// Public read of the daily brief. Refreshing (which hits every source and
// rewrites files) requires CRON_SECRET when it is configured.
function canRefresh(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const auth = request.headers.get("authorization") || "";
  return auth === `Bearer ${secret}` || new URL(request.url).searchParams.get("secret") === secret;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shouldRefresh = searchParams.get("refresh") === "true";

    if (shouldRefresh) {
      if (!canRefresh(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const freshData = await refreshNewsFeed();
      return NextResponse.json(freshData);
    }

    const data = getNewsData();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load news";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!canRefresh(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const data = await refreshNewsFeed();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to refresh news feed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
