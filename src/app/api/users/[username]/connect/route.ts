import { NextResponse } from "next/server";
import connectDB from "@/backend/config/database";
import { getSession } from "@/backend/config/session";
import User from "@/backend/models/user.model";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const session = getSession(req);
    if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    if (session.accountType !== "user") {
      return NextResponse.json({ error: "A user account is required" }, { status: 403 });
    }

    const { username: rawUsername } = await params;
    const targetUsername = String(rawUsername || "").trim().toLowerCase().replace(/^@+/, "");
    const { currentUsername, action } = await req.json().catch(() => ({}));
    const cleanCurrent = currentUsername ? String(currentUsername).trim().toLowerCase().replace(/^@+/, "") : "";

    if (session.username !== cleanCurrent) {
      return NextResponse.json({ error: "You can only change connections for your own account" }, { status: 403 });
    }
    if (action && !["connect", "disconnect"].includes(action)) {
      return NextResponse.json({ error: "Invalid connection action" }, { status: 400 });
    }

    await connectDB();
    const targetUser = await User.findOne({ username: targetUsername });
    if (!targetUser) return NextResponse.json({ error: "Target user not found" }, { status: 404 });

    const connections = targetUser.connections || [];
    const isConnected = connections.includes(cleanCurrent);
    const targetState = action === "connect" || (!action && !isConnected);
    if (targetState && !connections.includes(cleanCurrent)) {
      targetUser.connections.push(cleanCurrent);
    } else if (!targetState) {
      targetUser.connections = connections.filter((username: string) => username !== cleanCurrent);
    }

    await targetUser.save();
    return NextResponse.json({ connected: targetState, circleCount: targetUser.connections.length });
  } catch (error: any) {
    console.error("Connect API error:", error);
    return NextResponse.json({ error: error.message || "Failed to update connection" }, { status: 500 });
  }
}
