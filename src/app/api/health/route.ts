import { NextResponse } from "next/server";
import type { HealthResponse } from "@/types";

export async function GET(): Promise<NextResponse<HealthResponse>> {
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
