import { NextResponse } from "next/server";
import connectDB from "@/backend/config/database";
import User from "@/backend/models/user.model";
import Establishment from "@/backend/models/establishment.model";
import { clearSessionCookie, getSession } from "@/backend/config/session";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    await connectDB();
    const { username: rawUsername } = await params;
    const username = String(rawUsername || "").trim().toLowerCase().replace(/^@+/, "");

    const userDoc = await User.findOne({ username }).select("-password -email").lean();

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const user = {
      ...userDoc,
      circleCount: (userDoc.connections || []).length,
      spCount: (userDoc.savedPlaces || []).length
    };

    return NextResponse.json({ user });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const session = getSession(req);
    if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    const { username: rawUsername } = await params;
    const username = String(rawUsername || "").trim().toLowerCase().replace(/^@+/, "");
    if (session.username !== username) {
      return NextResponse.json({ error: "You can only delete your own account" }, { status: 403 });
    }

    await connectDB();
    const deleted = session.accountType === "user"
      ? await User.findOneAndDelete({ username })
      : await Establishment.findOneAndDelete({ username });
    if (!deleted) return NextResponse.json({ error: "Account not found" }, { status: 404 });

    const response = NextResponse.json({ message: "Account permanently deleted successfully" });
    response.headers.set("Set-Cookie", clearSessionCookie());
    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete account" }, { status: 500 });
  }
}
