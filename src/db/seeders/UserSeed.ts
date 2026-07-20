import prisma from "../client.js";
import bcrypt from "bcrypt";

async function userSeeder() {
  const defaultPassword = await bcrypt.hash("Secret123#", 10);

  // 1. Seed Admin
  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      name: "Super Admin",
      username: "admin",
      password: defaultPassword,
      email: "ajanajnaj@gmail.com",
      role: "admin",
      status: "active",
    },
  });

  // 2. Seed User
  await prisma.user.upsert({
    where: { username: "user_jhon@tms.com" },
    update: {},
    create: {
      name: "Jhon User",
      username: "user_jhon@tms.com",
      email: "akmkmsmom@gmail.com",
      password: defaultPassword,
      role: "user",
      status: "active",
    },
  });

  // 3. Seed Company
  await prisma.user.upsert({
    where: { username: "company_jane@tms.com" },
    update: {},
    create: {
      name: "Jane Company",
      username: "company_jane@tms.com",
      email: "akmskmskmm@gmail.com",
      password: defaultPassword,
      role: "company",
      status: "active",
    },
  });

  console.log("User, Admin, and Company seeding completed 🚀");
}

export default userSeeder;
