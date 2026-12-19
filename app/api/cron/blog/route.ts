import { NextRequest, NextResponse } from "next/server";
import { runPipeline } from "@/lib/pipeline/run.mjs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Single scheduler entry point. Protect with CRON_SECRET:
//   Authorization: Bearer <CRON_SECRET>     (Vercel Cron sends this automatically)
//   or ?secret=<CRON_SECRET>
function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // not configured: open (dev / preview)
  const auth = request.headers.get("authorization") || "";
  if (auth === `Bearer ${secret}`) return true;
  return new URL(request.url).searchParams.get("secret") === secret;
}

async function handle(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const params = new URL(request.url).searchParams;
    const ingestOnly = params.get("ingestOnly") === "true" || params.get("mode") === "ingest";
    const maxDrafts = Number(params.get("maxDrafts") || 2);
    const dryRun = params.get("dryRun") === "true";
    const result = await runPipeline({ ingestOnly, maxDrafts, dryRun });
    return NextResponse.json({
      ok: true,
      runId: result.runId,
      stats: result.stats,
      planned: result.planned,
      drafted: result.drafted,
      errors: result.errors,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Pipeline failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
