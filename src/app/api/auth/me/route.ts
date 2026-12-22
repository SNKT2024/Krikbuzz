import { NextResponse } from "next/server";
import { withRole } from "@/server/lib/rbac";
import { toPublicUser, userRepository } from "@/server/repositories/user.repository";
import type { ApiErrorResponse, PublicUser } from "@/types";

export const GET = withRole(
  ["fan", "admin"],
  async (_request, auth): Promise<NextResponse<{ user: PublicUser } | ApiErrorResponse>> => {
    const user = await userRepository.findById(auth.user.sub);
    if (!user) {
      return NextResponse.json(
        { error: "User not found", code: "USER_NOT_FOUND" },
        { status: 404 },
      );
    }
    return NextResponse.json({ user: toPublicUser(user) }, { status: 200 });
  },
);
