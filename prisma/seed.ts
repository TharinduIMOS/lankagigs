import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { CATEGORIES } from "../src/lib/constants";

const db = new PrismaClient();

async function main() {
  for (const [i, c] of CATEGORIES.entries()) {
    await db.category.upsert({ where: { slug: c.slug }, create: { ...c, sortOrder: i }, update: { ...c, sortOrder: i } });
  }

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    await db.user.upsert({
      where: { email },
      create: {
        email, name: "LankaGigs Admin", username: "admin", role: "ADMIN",
        passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 }), languages: [], skills: [],
      },
      update: { role: "ADMIN" },
    });
    console.log(`Admin ready: ${email}`);
  } else {
    console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD to create an admin account.");
  }
}

main().finally(() => db.$disconnect());
