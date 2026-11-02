/**
 * @file test-suspended-account.mjs
 * @description Targeted negative test for suspended user verification & reactivation.
 */

import { io } from "socket.io-client";
import fs from "node:fs";
import path from "node:path";

try {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf-8").split("\n");
    for (const line of lines) {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match && !process.env[match[1].trim()]) {
        process.env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, "");
      }
    }
  }
} catch {
  // Ignore env loading errors
}

const BACKEND_URL = process.env.TEST_BACKEND_URL || "http://localhost:3000";
const WS_URL = `${BACKEND_URL}/messages`;
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || process.env.DEMO_EMAIL || "admin@demo.com";
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || process.env.DEMO_PASSWORD;
const TECH_EMAIL = process.env.TEST_TECH_EMAIL || "tech@demo.com";
const TECH_PASSWORD = process.env.TEST_TECH_PASSWORD || process.env.DEMO_PASSWORD;

if (!ADMIN_PASSWORD || !TECH_PASSWORD) {
  console.error("Missing TEST_ADMIN_PASSWORD or TEST_TECH_PASSWORD in environment.");
  process.exit(1);
}

async function login(email, password) {
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Login failed for ${email}`);
  return res.json();
}

async function main() {
  console.log("=================================================================");
  console.log("  SUSPENDED ACCOUNT NEGATIVE TEST WITH REACTIVATION");
  console.log("=================================================================\n");

  const adminAuth = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
  const techAuth = await login(TECH_EMAIL, TECH_PASSWORD);
  console.log(`1. Authenticated Admin: ${adminAuth.user.email} (${adminAuth.user.id})`);
  console.log(`   Authenticated Tech:  ${techAuth.user.email} (${techAuth.user.id})`);

  const socketTech = io(WS_URL, {
    auth: { token: techAuth.accessToken },
    transports: ["websocket"],
  });

  await new Promise((resolve) => socketTech.on("connect", resolve));
  console.log(`2. Tech socket connected (userId: ${techAuth.user.id}, socketId: ${socketTech.id})`);

  let revokedReceived = null;
  socketTech.on("auth.revoked", (payload) => {
    console.log("4. RECEIVED auth.revoked from backend:", JSON.stringify(payload));
    revokedReceived = payload;
  });

  console.log(`3. Admin suspending user ${techAuth.user.id} in DB via POST /api/v1/users/:id/suspend...`);
  const suspendRes = await fetch(`${BACKEND_URL}/api/v1/users/${techAuth.user.id}/suspend`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminAuth.accessToken}`,
    },
    body: JSON.stringify({ reason: "Negative check verification" }),
  });
  console.log(`   Suspend status: ${suspendRes.status}`);

  console.log("   Tech socket emitting reauth (triggers DB active status verification)...");
  socketTech.emit("reauth", { token: techAuth.accessToken });

  await new Promise((resolve) => setTimeout(resolve, 1500));

  console.log(`5. Admin reactivating user ${techAuth.user.id} in DB via POST /api/v1/users/:id/reactivate...`);
  const reactivateRes = await fetch(`${BACKEND_URL}/api/v1/users/${techAuth.user.id}/reactivate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminAuth.accessToken}`,
    },
  });
  console.log(`   Reactivate status: ${reactivateRes.status}`);

  // Confirm in DB
  const userCheckRes = await fetch(`${BACKEND_URL}/api/v1/users/${techAuth.user.id}`, {
    headers: { Authorization: `Bearer ${adminAuth.accessToken}` },
  });
  const userData = await userCheckRes.json();
  const activeStatus = userData.data?.status || userData.status;
  console.log(`6. Final user status confirmed in PostgreSQL DB: ${activeStatus}`);

  socketTech.disconnect();

  if (revokedReceived?.reason === "User account suspended or not found" && activeStatus === "active") {
    console.log("\n-> PASS: Backend emitted auth.revoked with exact database suspension reason, and user is confirmed active.");
  } else {
    throw new Error(`FAIL: Unexpected revoke payload or user not active: ${JSON.stringify(revokedReceived)}`);
  }
}

main().catch((err) => {
  console.error("FATAL ERROR:", err);
  process.exit(1);
});
