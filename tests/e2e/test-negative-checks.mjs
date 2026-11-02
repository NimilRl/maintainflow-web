/**
 * @file test-negative-checks.mjs
 * @description Negative and auth lifecycle verification for MaintainFlow Realtime Messages (Milestone F5a).
 * Tests against the live NestJS backend running on port 3000.
 *
 * All tests use REAL logins against /api/v1/auth/login.
 * No JWT secrets or token-minting logic are contained in this frontend repository.
 * Credentials come exclusively from environment variables or .env.local (no hardcoded passwords).
 *
 * Verifies:
 * 1. Expiry & Reauth Lifecycle: tested against backend with TEST_JWT_ACCESS_EXPIRES_IN=2s.
 *    Client receives auth.expiring, refreshes access token via POST /api/v1/auth/refresh,
 *    and emits 'reauth' with new token while socket stays connected.
 * 2. Suspended User Database Check: real user connects socket; Admin suspends user in database
 *    via REST API; user socket receives 'auth.revoked' with reason "User account suspended or not found";
 *    Admin immediately reactivates user.
 * 3. Non-participant Subscription Rejection: user attempting unauthorized subscription receives
 *    'subscribe_error' / 'error' rejection event.
 */

import { io } from "socket.io-client";
import fs from "node:fs";
import path from "node:path";

// Load .env.local if present (without overriding existing environment variables)
try {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf-8").split("\n");
    for (const line of lines) {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const val = match[2].trim().replace(/^["']|["']$/g, "");
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
} catch {
  // Ignore env loading errors
}

const BACKEND_URL =
  process.env.TEST_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:3000";

const WS_URL =
  process.env.TEST_WS_URL ||
  process.env.NEXT_PUBLIC_MESSAGES_WS_URL ||
  `${BACKEND_URL}/messages`;

const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || process.env.DEMO_EMAIL || "admin@demo.com";
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || process.env.DEMO_PASSWORD;

const TECH_EMAIL = process.env.TEST_TECH_EMAIL || "tech@demo.com";
const TECH_PASSWORD = process.env.TEST_TECH_PASSWORD || process.env.DEMO_PASSWORD;

if (!ADMIN_PASSWORD || !TECH_PASSWORD) {
  console.error("ERROR: Missing required credentials.");
  console.error("Please supply TEST_ADMIN_PASSWORD and TEST_TECH_PASSWORD (or DEMO_PASSWORD) via environment variables.");
  process.exit(1);
}

async function login(email, password) {
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`Login failed for ${email}: ${res.statusText}`);
  }
  return res.json();
}

async function main() {
  console.log("=================================================================");
  console.log("  MESSAGES GATEWAY AUTH LIFECYCLE & NEGATIVE CHECKS (F5a)");
  console.log(`  Backend URL: ${BACKEND_URL}`);
  console.log(`  WebSocket URL: ${WS_URL}`);
  console.log("  Security: Real backend logins only. No JWT minting in frontend.");
  console.log("  Credentials: Sourced strictly from environment variables.");
  console.log("=================================================================\n");

  const adminAuth = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
  console.log(`Authenticated Admin: ${adminAuth.user.email} (${adminAuth.user.id})`);

  // ──────────────────────────────────────────────────────────────────────────
  // Check 1: Real Expiry & Reauth Lifecycle (TEST_JWT_ACCESS_EXPIRES_IN=2s)
  // ──────────────────────────────────────────────────────────────────────────
  console.log("\n--- Check 1: Real Expiry & Reauth (Server TEST_JWT_ACCESS_EXPIRES_IN=2s) ---");
  const socketExpiring = io(WS_URL, {
    auth: { token: adminAuth.accessToken },
    transports: ["websocket"],
  });

  await new Promise((resolve) => socketExpiring.on("connect", resolve));
  console.log(`1. Socket connected with real login token (socketId: ${socketExpiring.id})`);

  let check1Passed = false;
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("Check 1 timed out waiting for auth.expiring / reauth.success. (Ensure backend was started with TEST_JWT_ACCESS_EXPIRES_IN=2s)"));
    }, 6000);

    socketExpiring.on("auth.expiring", async (expData) => {
      console.log("2. RECEIVED auth.expiring from backend:", JSON.stringify(expData));
      console.log("3. Client requesting refreshed access token via POST /api/v1/auth/refresh...");
      try {
        const refreshRes = await fetch(`${BACKEND_URL}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: adminAuth.user.id,
            refreshToken: adminAuth.refreshToken,
          }),
        });
        const refreshData = await refreshRes.json();
        const newToken = refreshData.accessToken;
        if (!newToken) {
          throw new Error("Failed to obtain refreshed accessToken from backend");
        }
        console.log("4. Refreshed token acquired. Emitting 'reauth' with new token...");
        socketExpiring.emit("reauth", { token: newToken });
      } catch (err) {
        clearTimeout(timeout);
        reject(err);
      }
    });

    socketExpiring.on("reauth.success", (res) => {
      console.log("5. RECEIVED reauth.success:", JSON.stringify(res));
      console.log(`6. Socket connected status: ${socketExpiring.connected}`);
      if (socketExpiring.connected) {
        check1Passed = true;
        clearTimeout(timeout);
        resolve();
      } else {
        clearTimeout(timeout);
        reject(new Error("Socket disconnected during reauth!"));
      }
    });

    socketExpiring.on("auth.revoked", (err) => {
      clearTimeout(timeout);
      reject(new Error(`Unexpected auth.revoked during Check 1: ${JSON.stringify(err)}`));
    });
  });

  socketExpiring.disconnect();
  if (!check1Passed) {
    throw new Error("Check 1 FAILED: Expected reauth.success while socket stayed connected!");
  }
  console.log("-> Check 1 PASSED: auth.expiring -> token refresh -> reauth.success while socket stayed connected.");

  // ──────────────────────────────────────────────────────────────────────────
  // Check 2: Account Suspended in Database after Socket Connected -> auth.revoked
  // ──────────────────────────────────────────────────────────────────────────
  console.log("\n--- Check 2: Account Suspended in Database after Socket Connected ---");
  const techAuth = await login(TECH_EMAIL, TECH_PASSWORD);
  console.log(`Authenticated Tech: ${techAuth.user.email} (${techAuth.user.id})`);

  const socketTech = io(WS_URL, {
    auth: { token: techAuth.accessToken },
    transports: ["websocket"],
  });

  await new Promise((resolve) => socketTech.on("connect", resolve));
  console.log(`1. Tech socket connected (userId: ${techAuth.user.id}, socketId: ${socketTech.id})`);

  let check2Passed = false;
  let receivedRevokeReason = "";

  await new Promise(async (resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("Check 2 timed out waiting for auth.revoked"));
    }, 8000);

    socketTech.on("auth.revoked", (payload) => {
      console.log("4. RECEIVED auth.revoked from backend:", JSON.stringify(payload));
      receivedRevokeReason = payload?.reason || "";
      if (receivedRevokeReason === "User account suspended or not found") {
        check2Passed = true;
      }
      clearTimeout(timeout);
      resolve();
    });

    try {
      console.log(`2. Admin suspending user ${techAuth.user.id} in DB via POST /api/v1/users/:id/suspend...`);
      const suspendRes = await fetch(`${BACKEND_URL}/api/v1/users/${techAuth.user.id}/suspend`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminAuth.accessToken}`,
        },
        body: JSON.stringify({ reason: "Negative check verification" }),
      });

      if (!suspendRes.ok) {
        throw new Error(`Failed to suspend user: ${suspendRes.statusText}`);
      }
      console.log("   User suspended in PostgreSQL DB (status: 200).");

      console.log("3. Tech socket emitting reauth (backend validates DB active status)...");
      socketTech.emit("reauth", { token: techAuth.accessToken });
    } catch (err) {
      clearTimeout(timeout);
      reject(err);
    }
  });

  // Always reactivate user immediately after test
  console.log(`5. Admin reactivating user ${techAuth.user.id} in DB via POST /api/v1/users/:id/reactivate...`);
  const reactivateRes = await fetch(`${BACKEND_URL}/api/v1/users/${techAuth.user.id}/reactivate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminAuth.accessToken}`,
    },
  });
  console.log(`   User reactivated (status: ${reactivateRes.status}).`);

  socketTech.disconnect();

  if (!check2Passed) {
    throw new Error(
      `Check 2 FAILED: Expected reason 'User account suspended or not found', got '${receivedRevokeReason}'`
    );
  }
  console.log("-> Check 2 PASSED: Backend verified DB suspension and emitted auth.revoked (not malformed token error).");

  // ──────────────────────────────────────────────────────────────────────────
  // Check 3: Non-participant Subscribing to Inaccessible Conversation
  // ──────────────────────────────────────────────────────────────────────────
  console.log("\n--- Check 3: Non-participant Subscribing to Inaccessible Conversation ---");
  const techFreshAuth = await login(TECH_EMAIL, TECH_PASSWORD);
  const socketNonParticipant = io(WS_URL, {
    auth: { token: techFreshAuth.accessToken },
    transports: ["websocket"],
  });

  await new Promise((resolve) => socketNonParticipant.on("connect", resolve));
  console.log(`1. Tech socket connected (${techFreshAuth.user.id})`);

  let check3Passed = false;
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("Check 3 timed out waiting for subscription error"));
    }, 5000);

    const onDenied = (err) => {
      console.log("2. RECEIVED subscription rejection from gateway:", JSON.stringify(err));
      check3Passed = true;
      clearTimeout(timeout);
      resolve();
    };

    socketNonParticipant.on("subscribe_error", onDenied);
    socketNonParticipant.on("error", onDenied);

    console.log("   Emitting subscribe_conversation for inaccessible ID: conv-inaccessible-999...");
    socketNonParticipant.emit("subscribe_conversation", { conversationId: "conv-inaccessible-999" });
  });

  socketNonParticipant.disconnect();

  if (!check3Passed) {
    throw new Error("Check 3 FAILED: Expected subscription denial for non-participant!");
  }
  console.log("-> Check 3 PASSED: Subscription rejection received for unauthorized conversation.");

  console.log("\n=================================================================");
  console.log("  ALL NEGATIVE AND AUTH CHECKS PASSED USING REAL LOGINS!");
  console.log("=================================================================\n");
}

main().catch((err) => {
  console.error("\nFATAL ERROR in negative checks:", err);
  process.exit(1);
});
