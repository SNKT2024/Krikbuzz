import { NextResponse } from "next/server";
import { getLiveMatches } from "@/server/services/match.service";
import type { ApiErrorResponse, LiveMatchesResponse } from "@/types";

export async function GET(): Promise<
  NextResponse<LiveMatchesResponse | ApiErrorResponse>
> {
  try {
    const matches = await getLiveMatches();
    return NextResponse.json({ matches }, { status: 200 });
  } catch (error) {
    console.error("[matches] Failed to fetch live matches:", error);
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
