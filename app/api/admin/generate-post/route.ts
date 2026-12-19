import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { runPipeline } from "@/lib/pipeline/run.mjs";

export const maxDuration = 300;

// "Daily Research Sweep" button in /admin: runs the same pipeline as the cron,
// capped so a click stays fast.
export async function POST() {
  if (!isAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runPipeline({ maxDrafts: 2 });
    return NextResponse.json({
      ok: true,
      runId: result.runId,
      stats: result.stats,
      drafted: result.drafted,
      message: result.drafted.length
        ? `${result.drafted.length} draft(s) added to the review queue`
        : "No new drafts this run (everything was already handled or sources were quiet)",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to run automated content engine";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
