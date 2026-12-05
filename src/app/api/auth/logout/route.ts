import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/backend/config/session";

export async function POST() {
  const response = NextResponse.json({ message: "Logged out" });
  response.headers.set("Set-Cookie", clearSessionCookie());
  return response;
}
