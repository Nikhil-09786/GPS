import { NextResponse } from "next/server";
import connectDB from "@/backend/config/database";
import { createSessionCookie, getSession } from "@/backend/config/session";
import Establishment from "@/backend/models/establishment.model";
import User from "@/backend/models/user.model";

export async function PUT(req: Request) {
  try {
    const session = getSession(req);
    if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    await connectDB();
    const { currentUsername, username, description, image, menuImage } = await req.json();
    if (!currentUsername) {
      return NextResponse.json({ error: "Current username is required" }, { status: 400 });
    }

    const cleanCurrent = String(currentUsername).trim().toLowerCase().replace(/^@+/, "");
    if (session.accountType !== "establishment" || session.username !== cleanCurrent) {
      return NextResponse.json({ error: "You can only edit your own establishment profile" }, { status: 403 });
    }

    const establishment = await Establishment.findOne({ username: cleanCurrent });
    if (!establishment) {
      return NextResponse.json({ error: "Establishment profile not found" }, { status: 404 });
    }

    if (username && username.trim().toLowerCase() !== cleanCurrent) {
      const cleanNew = String(username).trim().toLowerCase().replace(/^@+/, "");
      if (!/^[a-z0-9._]{3,30}$/.test(cleanNew)) {
        return NextResponse.json({ error: "Username must be 3–30 lowercase letters, numbers, dots or underscores" }, { status: 400 });
      }
      const [userTaken, establishmentTaken] = await Promise.all([
        User.exists({ username: cleanNew }),
        Establishment.exists({ username: cleanNew })
      ]);
      if (userTaken || establishmentTaken) {
        return NextResponse.json({ error: `@${cleanNew} is already taken` }, { status: 409 });
      }
      establishment.username = cleanNew;
    }

    if (typeof description === "string") establishment.description = description;
    if (typeof image === "string") establishment.image = image;
    if (typeof menuImage === "string") establishment.menuImage = menuImage;

    await establishment.save();
    const response = NextResponse.json({
      message: "Place profile updated successfully",
      establishment: {
        establishmentName: establishment.establishmentName,
        username: establishment.username,
        email: establishment.email,
        image: establishment.image,
        menuImage: establishment.menuImage,
        description: establishment.description,
        category: establishment.category,
        location: establishment.location
      }
    });
    if (establishment.username !== session.username) {
      response.headers.set("Set-Cookie", createSessionCookie(establishment.username, "establishment"));
    }
    return response;
  } catch (error: any) {
    console.error("Establishment profile update error:", error);
    return NextResponse.json({ error: error.message || "Failed to update place profile" }, { status: 500 });
  }
}
