import { NextResponse, type NextRequest } from "next/server";
import { AuthError, registerUser } from "@/server/services/auth.service";
import { signupSchema } from "@/shared/validation/auth";
import type { ApiErrorResponse, PublicUser } from "@/types";

export async function POST(
  request: NextRequest,
): Promise<NextResponse<{ user: PublicUser } | ApiErrorResponse>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Validation failed",
        code: "VALIDATION_ERROR",
      },
      { status: 400 },
    );
  }

  try {
    const user = await registerUser(parsed.data);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode },
      );
    }
    console.error("[auth/signup] Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
