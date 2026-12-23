import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getMatchBallsSince, MatchError } from "@/server/services/match.service";
import type { ApiErrorResponse, MatchBallsResponse } from "@/types";

const uuidSchema = z.string().uuid("Invalid match id");
const sinceSchema = z
  .string()
  .regex(/^\d+$/, "Query param 'since' must be a non-negative integer")
  .transform((val) => Number(val));

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse<MatchBallsResponse | ApiErrorResponse>> {
  const { id } = await context.params;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: parsedId.error.issues[0]?.message ?? "Invalid match id", code: "INVALID_MATCH_ID" },
      { status: 400 },
    );
  }

  const rawSince = request.nextUrl.searchParams.get("since");
  let since = 0;

  if (rawSince !== null) {
    const parsedSince = sinceSchema.safeParse(rawSince);
    if (!parsedSince.success) {
      return NextResponse.json(
        {
          error: parsedSince.error.issues[0]?.message ?? "Invalid 'since' parameter",
          code: "INVALID_SINCE_PARAM",
        },
        { status: 400 },
      );
    }
    since = parsedSince.data;
  }

  try {
    const balls = await getMatchBallsSince(parsedId.data, since);
    return NextResponse.json({ balls }, { status: 200 });
  } catch (error) {
    if (error instanceof MatchError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode },
      );
    }
    console.error("[matches/balls] Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
