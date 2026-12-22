import { NextResponse, type NextRequest } from "next/server";
import { clearAuthCookies } from "@/server/lib/cookies";
import { extractAccessTokenFromHeaders } from "@/server/lib/jwt";
import { logoutUser } from "@/server/services/auth.service";
import { REFRESH_TOKEN_COOKIE } from "@/shared/constants/auth";

export async function POST(
  request: NextRequest,
): Promise<NextResponse<{ success: true }>> {
  const accessToken = extractAccessTokenFromHeaders(request.headers);
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  await logoutUser({ accessToken, refreshToken });

  const response = NextResponse.json<{ success: true }>(
    { success: true },
    { status: 200 },
  );
  clearAuthCookies(response);
  return response;
}
