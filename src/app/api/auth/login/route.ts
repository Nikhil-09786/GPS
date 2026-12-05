import { NextResponse } from "next/server";
import connectDB from "@/backend/config/database";
import { verifyPassword } from "@/backend/config/password";
import { createSessionCookie } from "@/backend/config/session";
import User from "@/backend/models/user.model";
import Establishment from "@/backend/models/establishment.model";

export async function POST(req: Request) {
  try {
    const { identifier, password } = await req.json();

    if (typeof identifier !== "string" || typeof password !== "string" || !identifier || !password) {
      return NextResponse.json({ error: "Please enter username/email and password" }, { status: 400 });
    }

    await connectDB();
    const cleanIdentifier = identifier.trim().toLowerCase().replace(/^@+/, "");

    const userDoc = await User.findOne({
      $or: [{ username: cleanIdentifier }, { email: cleanIdentifier }]
    });

    if (userDoc) {
      if (!(await verifyPassword(password, userDoc.password))) {
        return NextResponse.json({ error: "Invalid password" }, { status: 401 });
      }

      const response = NextResponse.json({
        message: "Login successful",
        accountType: "user",
        username: userDoc.username,
        user: { name: userDoc.name, username: userDoc.username, email: userDoc.email }
      });
      response.headers.set("Set-Cookie", createSessionCookie(userDoc.username, "user"));
      return response;
    }

    const estDoc = await Establishment.findOne({
      $or: [{ username: cleanIdentifier }, { email: cleanIdentifier }]
    });

    if (estDoc) {
      if (!(await verifyPassword(password, estDoc.password))) {
        return NextResponse.json({ error: "Invalid password" }, { status: 401 });
      }

      const response = NextResponse.json({
        message: "Login successful",
        accountType: "establishment",
        username: estDoc.username,
        establishment: {
          establishmentName: estDoc.establishmentName,
          username: estDoc.username,
          email: estDoc.email
        }
      });
      response.headers.set("Set-Cookie", createSessionCookie(estDoc.username, "establishment"));
      return response;
    }

    return NextResponse.json({ error: "Account not found with this username or email" }, { status: 404 });
  } catch (error: any) {
    console.error("Login API error:", error);
    return NextResponse.json({ error: error.message || "Login failed" }, { status: 500 });
  }
}
