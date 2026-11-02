async function main() {
  const email = process.env.TEST_ADMIN_EMAIL || process.env.DEMO_EMAIL || "admin@demo.com";
  const password = process.env.TEST_ADMIN_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing required password. Please set TEST_ADMIN_PASSWORD or DEMO_PASSWORD.");
  }

  const loginRes = await fetch("http://localhost:4000/api/backend/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const authData = await loginRes.json();
  const token = authData.data?.accessToken || authData.accessToken;
  console.log("Token acquired for admin@demo.com:", Boolean(token));

  const headers = {
    Authorization: `Bearer ${token}`,
    "X-Site-Id": "demo-site-001",
    "Content-Type": "application/json",
  };

  // 1. Test GET /conversations
  const convRes = await fetch("http://localhost:4000/api/backend/v1/conversations", {
    headers,
  });
  console.log("GET /v1/conversations HTTP Status:", convRes.status);
  const convJson = await convRes.json().catch(() => null);
  console.log("GET /v1/conversations body:", JSON.stringify(convJson, null, 2));

  const convId = convJson?.data?.[0]?.id || "demo-dm-001";

  // 2. Test GET /conversations/:id
  const singleRes = await fetch(`http://localhost:4000/api/backend/v1/conversations/${convId}`, {
    headers,
  });
  console.log("GET /v1/conversations/:id HTTP Status:", singleRes.status);
  const singleJson = await singleRes.json().catch(() => null);
  console.log("GET /v1/conversations/:id body:", JSON.stringify(singleJson, null, 2));

  // 3. Test GET /conversations/:id/messages
  const msgRes = await fetch(`http://localhost:4000/api/backend/v1/conversations/${convId}/messages`, {
    headers,
  });
  console.log("GET /v1/conversations/:id/messages HTTP Status:", msgRes.status);
  const msgJson = await msgRes.json().catch(() => null);
  console.log("GET /v1/conversations/:id/messages body:", JSON.stringify(msgJson, null, 2));

  // 4. Test POST /conversations/:id/messages
  const clientMsgId = `client-test-${Date.now()}`;
  const sendRes = await fetch(`http://localhost:4000/api/backend/v1/conversations/${convId}/messages`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      clientMessageId: clientMsgId,
      body: "Real API verification message from automated test suite.",
    }),
  });
  console.log("POST /v1/conversations/:id/messages HTTP Status:", sendRes.status);
  const sendJson = await sendRes.json().catch(() => null);
  console.log("POST /v1/conversations/:id/messages body:", JSON.stringify(sendJson, null, 2));

  // 5. Test idempotency (retry same clientMessageId)
  const retryRes = await fetch(`http://localhost:4000/api/backend/v1/conversations/${convId}/messages`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      clientMessageId: clientMsgId,
      body: "Real API verification message from automated test suite.",
    }),
  });
  console.log("POST /v1/conversations/:id/messages (Idempotent Retry) HTTP Status:", retryRes.status);
  const retryJson = await retryRes.json().catch(() => null);
  console.log("POST /v1/conversations/:id/messages (Idempotent Retry) body:", JSON.stringify(retryJson, null, 2));
}

main().catch(console.error);
