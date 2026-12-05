import { NextResponse } from "next/server";
import connectDB from "@/backend/config/database";
import { createSessionCookie, getSession } from "@/backend/config/session";
import User from "@/backend/models/user.model";

export async function PUT(req: Request) {
  try {
    const session = getSession(req);
    if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    await connectDB();
    const { currentUsername, username, bio, image } = await req.json();
    if (!currentUsername) {
      return NextResponse.json({ error: "Current username is required" }, { status: 400 });
    }

    const cleanCurrent = String(currentUsername).trim().toLowerCase().replace(/^@+/, "");
    if (session.accountType !== "user" || session.username !== cleanCurrent) {
      return NextResponse.json({ error: "You can only edit your own user profile" }, { status: 403 });
    }

    const userDoc = await User.findOne({ username: cleanCurrent });
    if (!userDoc) return NextResponse.json({ error: "User profile not found" }, { status: 404 });

    if (username && username.trim().toLowerCase() !== cleanCurrent) {
      const cleanNew = String(username).trim().toLowerCase().replace(/^@+/, "");
      if (!/^[a-z0-9._]{3,30}$/.test(cleanNew)) {
        return NextResponse.json({ error: "Username must be 3–30 lowercase letters, numbers, dots or underscores" }, { status: 400 });
      }
      const existing = await User.findOne({ username: cleanNew });
      if (existing) return NextResponse.json({ error: `@${cleanNew} is already taken` }, { status: 409 });
      userDoc.username = cleanNew;
    }

    if (typeof bio === "string") userDoc.bio = bio;
    if (typeof image === "string") userDoc.image = image;
    await userDoc.save();

    const response = NextResponse.json({
      message: "Profile updated successfully",
      user: {
        name: userDoc.name,
        username: userDoc.username,
        email: userDoc.email,
        image: userDoc.image,
        bio: userDoc.bio,
        occupation: userDoc.occupation,
        college: userDoc.college,
        location: userDoc.location
      }
    });
    if (userDoc.username !== session.username) {
      response.headers.set("Set-Cookie", createSessionCookie(userDoc.username, "user"));
    }
    return response;
  } catch (error: any) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: error.message || "Failed to update profile" }, { status: 500 });
  }
}
