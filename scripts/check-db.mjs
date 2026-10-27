import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { PrismaClient } = require("e:/antigravity demo/backend/node_modules/@prisma/client");

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/maintainflow?schema=public",
    },
  },
});

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, email: true, tenantId: true } });
  console.log("Users in DB:", users.slice(0, 5));

  const permissions = await prisma.permission.findMany({ select: { id: true, key: true } });
  console.log("Permissions containing message:", permissions.filter((p) => p.key.includes("message")));

  const siteAccess = await prisma.userSiteAccess.findMany({
    include: {
      role: {
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      },
    },
  });
  console.log(
    "SiteAccess in DB:",
    siteAccess.map((sa) => ({
      userId: sa.userId,
      siteId: sa.siteId,
      role: sa.role.name,
      perms: sa.role.rolePermissions.map((rp) => rp.permission.key).filter((k) => k.includes("message")),
    }))
  );

  const convs = await prisma.conversation.findMany();
  console.log("Conversations in DB count:", convs.length);
  if (convs.length > 0) {
    console.log("Sample conversation:", convs[0]);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
