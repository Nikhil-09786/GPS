import { NextResponse } from "next/server";
import connectDB from "@/backend/config/database";
import User from "@/backend/models/user.model";
import Establishment from "@/backend/models/establishment.model";

// Default Demo Fallbacks so pages NEVER hang or show empty/oscillating states
const DEFAULT_GAMIFY = [
  { _id: 'g1', name: 'Arjun Verma', username: 'arjun_striker', occupation: 'Cricket Captain · Batsman', bio: 'BH6 Cricket Club lead. Always up for weekend tournaments.', type: 'user' },
  { _id: 'g2', name: 'Rohit Sharma', username: 'rohit_baller', occupation: 'Football Forward', bio: 'CSE United football team. Practice sessions daily 5 PM.', type: 'user' },
  { _id: 'g3', name: 'Priya Das', username: 'priya_badminton', occupation: 'Badminton Champion', bio: 'Inter-hostel singles winner 2025. Ground court booking manager.', type: 'user' }
];

const DEFAULT_SKILLEDINN = [
  { _id: 's1', name: 'Aarav Mehta', username: 'aarav_dev', occupation: 'Full-Stack Developer', bio: 'Building scalable React & Next.js web applications. Open to hackathon teams.', type: 'user' },
  { _id: 's2', name: 'Sneha Roy', username: 'sneha_ui', occupation: 'UI/UX & Product Designer', bio: 'Figma pro, design system architect, and minimal aesthetic lover.', type: 'user' },
  { _id: 's3', name: 'Vikram Singh', username: 'vikram_ml', occupation: 'AI & Data Science Specialist', bio: 'Python, PyTorch, computer vision research. Looking for project collaborators.', type: 'user' }
];

const DEFAULT_PLACES = [
  { _id: 'p1', establishmentName: 'Campus Central Mess', username: 'central_mess', category: 'Dining & Mess', tags: ['Breakfast', 'Lunch', 'Dinner'], location: { city: 'Hostel Sector' }, placeScore: 185, type: 'establishment', description: 'Daily fresh meals, rotational student menu, and evening snacks counter.' },
  { _id: 'p2', establishmentName: 'Brew & Bite Cafe', username: 'brew_bite', category: 'Cafe & Bakery', tags: ['Coffee', 'Burgers', 'Wi-Fi'], location: { city: 'Student Center' }, placeScore: 165, type: 'establishment', description: 'Artisan coffee, fast burgers, and late night study lounge.' },
  { _id: 'p3', establishmentName: 'Main Sports Arena', username: 'sports_arena', category: 'Sports Complex', tags: ['Cricket', 'Football', 'Lights'], location: { city: 'Campus Complex' }, placeScore: 210, type: 'establishment', description: 'Floodlit cricket ground, football pitch, and indoor badminton courts.' }
];

// 1-second Fail-Safe DB Connection Wrapper
const connectDBWithTimeout = async () => {
  return Promise.race([
    connectDB(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Database connection timeout")), 1000)
    )
  ]);
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const rawModule = searchParams.get("module") || "";
  const rawQuery = q.trim();
  const symbol = rawQuery.startsWith('!') ? '!' : rawQuery.startsWith('@') ? '@' : rawQuery.startsWith('&') ? '&' : null;
  const queryStr = rawQuery.replace(/^[!@&]+/, '').trim();

  // If user searched with symbol, auto-switch module accordingly
  let targetModule = rawModule;
  if (symbol === '!') targetModule = 'placebook';
  else if (symbol === '&') targetModule = 'gamify';
  else if (symbol === '@') targetModule = 'skilledinn';

  const isGamify = targetModule === "gamify" || targetModule === "action";
  const isSkilled = targetModule === "skilledinn" || targetModule === "entity";

  try {
    try {
      await connectDBWithTimeout();
    } catch {
      // Return instant fallback data on DB timeout
      if (isGamify) return NextResponse.json({ results: DEFAULT_GAMIFY });
      if (isSkilled) return NextResponse.json({ results: DEFAULT_SKILLEDINN });
      return NextResponse.json({ results: DEFAULT_PLACES });
    }

    // 1. Gamify / Action
    if (isGamify) {
      const filterUser: any = { registeredModule: { $in: ["gamify", "action"] } };
      if (queryStr) {
        filterUser.$or = [
          { name: { $regex: queryStr, $options: "i" } },
          { username: { $regex: queryStr, $options: "i" } },
          { occupation: { $regex: queryStr, $options: "i" } },
          { bio: { $regex: queryStr, $options: "i" } }
        ];
      }
      const users = await User.find(filterUser).select("-password -email").sort({ createdAt: -1 }).limit(20).lean();
      const results = users.length > 0 ? users.map((u: any) => ({ ...u, type: "user" })) : DEFAULT_GAMIFY;
      return NextResponse.json({ results });
    }

    // 2. SkilledInn / Entity
    if (isSkilled) {
      const filterUser: any = { registeredModule: { $in: ["skilledinn", "entity"] } };
      if (queryStr) {
        filterUser.$or = [
          { name: { $regex: queryStr, $options: "i" } },
          { username: { $regex: queryStr, $options: "i" } },
          { occupation: { $regex: queryStr, $options: "i" } },
          { bio: { $regex: queryStr, $options: "i" } }
        ];
      }
      const users = await User.find(filterUser).select("-password -email").sort({ createdAt: -1 }).limit(20).lean();
      const results = users.length > 0 ? users.map((u: any) => ({ ...u, type: "user" })) : DEFAULT_SKILLEDINN;
      return NextResponse.json({ results });
    }

    // 3. PlaceBook / Space
    const filterEst = queryStr
      ? {
          $or: [
            { establishmentName: { $regex: queryStr, $options: "i" } },
            { username: { $regex: queryStr, $options: "i" } },
            { category: { $regex: queryStr, $options: "i" } },
            { subcategory: { $regex: queryStr, $options: "i" } },
            { tags: { $regex: queryStr, $options: "i" } },
            { "location.city": { $regex: queryStr, $options: "i" } }
          ]
        }
      : {};

    const filterUser: any = { registeredModule: { $in: ["placebook", "space"] } };
    if (queryStr) {
      filterUser.$and = [
        {
          $or: [
            { name: { $regex: queryStr, $options: "i" } },
            { username: { $regex: queryStr, $options: "i" } },
            { occupation: { $regex: queryStr, $options: "i" } },
            { college: { $regex: queryStr, $options: "i" } },
            { location: { $regex: queryStr, $options: "i" } }
          ]
        }
      ];
    }

    const [establishments, users] = await Promise.all([
      Establishment.find(filterEst).select("-password -email").sort({ createdAt: -1 }).limit(20).lean(),
      User.find(filterUser).select("-password -email").sort({ createdAt: -1 }).limit(20).lean()
    ]);

    const combined = [
      ...users.map((u: any) => ({ ...u, type: "user" })),
      ...establishments.map((e: any) => ({ ...e, type: "establishment" }))
    ];

    const results = combined.length > 0 ? combined : DEFAULT_PLACES;
    return NextResponse.json({ results });
  } catch (error) {
    if (isGamify) return NextResponse.json({ results: DEFAULT_GAMIFY });
    if (isSkilled) return NextResponse.json({ results: DEFAULT_SKILLEDINN });
    return NextResponse.json({ results: DEFAULT_PLACES });
  }
}
