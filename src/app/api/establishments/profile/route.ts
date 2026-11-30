import { NextResponse } from "next/server";
import connectDB from "@/backend/config/database";
import Establishment from "@/backend/models/establishment.model";
import User from "@/backend/models/user.model";

export async function PUT(req: Request) {
  try {
    await connectDB();
    const { currentUsername, username, description, image, menuImage } = await req.json();

    if (!currentUsername) {
      return NextResponse.json({ error: "Current username is required" }, { status: 400 });
    }

    const cleanCurrent = String(currentUsername).trim().toLowerCase().replace(/^@+/, "");
    
    // Check if establishment exists
    const estExists = await Establishment.findOne({ username: cleanCurrent });
    if (!estExists) {
      return NextResponse.json({ error: "Establishment profile not found" }, { status: 404 });
    }

    const updateDoc: any = {};

    // Check if new username is taken by another place or user
    if (username && username.trim().toLowerCase() !== cleanCurrent) {
      const cleanNew = username.trim().toLowerCase().replace(/^@+/, "");
      const userTaken = await User.exists({ username: cleanNew });
      const estTaken = await Establishment.exists({ username: cleanNew });

      if (userTaken || estTaken) {
        return NextResponse.json({ error: `@${cleanNew} is already taken` }, { status: 409 });
      }
      updateDoc.username = cleanNew;
    }

    if (typeof description === "string") {
      updateDoc.description = description;
    }

    if (typeof image === "string") {
      updateDoc.image = image;
    }

    if (typeof menuImage === "string") {
      updateDoc.menuImage = menuImage;
    }

    // Atomic update directly in MongoDB Atlas using findOneAndUpdate with $set
    const updatedEst = await Establishment.findOneAndUpdate(
      { username: cleanCurrent },
      { $set: updateDoc },
      { new: true, strict: false }
    );

    return NextResponse.json({
      message: "Place profile updated successfully",
      establishment: {
        establishmentName: updatedEst.establishmentName,
        username: updatedEst.username,
        email: updatedEst.email,
        image: updatedEst.image,
        menuImage: updatedEst.menuImage,
        description: updatedEst.description,
        category: updatedEst.category,
        location: updatedEst.location
      }
    });
  } catch (error: any) {
    console.error("Establishment profile update error:", error);
    return NextResponse.json({ error: error.message || "Failed to update place profile" }, { status: 500 });
  }
}
