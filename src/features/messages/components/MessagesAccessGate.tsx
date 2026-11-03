/**
 * @file MessagesAccessGate.tsx
 * @description Second gate on the Messages routes (the first is the NEXT_PUBLIC_MESSAGES_ENABLED flag in
 * MessagesGate). Renders the no-access state instead of its children when the effective permission list
 * is KNOWN and lacks messages.read, so the shell, its queries and the websocket are never mounted.
 *
 * Until /auth/me has settled the children are held back behind a skeleton, otherwise the shell would fire
 * its Messages requests during that window and a user without access would still hit the API. The wait is
 * normally zero: the sidebar already fetched /auth/me. Once settled, an UNKNOWN list (error, or the backend
 * does not send activePermissions yet) renders the children, so nothing changes before the backend deploy.
 * The server still rejects anything not allowed.
 */
"use client";

import React from "react";
import { PageShell } from "@/components/shared";
import { LoadingState } from "@/components/states/LoadingState";
import { useEffectivePermissions } from "@/features/auth/hooks/useCan";
import { MessagesNoAccess } from "./MessagesNoAccess";

export function MessagesAccessGate({ children }: { children: React.ReactNode }) {
  const { keys, ready } = useEffectivePermissions();

  if (!ready) {
    return (
      <PageShell>
        <LoadingState rows={4} />
      </PageShell>
    );
  }
  if (keys && !keys.has("messages.read")) return <MessagesNoAccess />;
  return <>{children}</>;
}

export default MessagesAccessGate;
