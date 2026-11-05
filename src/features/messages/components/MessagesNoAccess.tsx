/**
 * @file MessagesNoAccess.tsx
 * @description Informational no-access state for the Messages routes when the effective permission list
 * is known and lacks messages.read. No CTA (rules.md section 4). It renders no data hooks, so nothing
 * calls /conversations or /messages and no realtime connection opens.
 */
import React from "react";
import { NoAccess } from "@/components/states/NoAccess";
import { ACCESS_COPY } from "@/features/auth/accessCopy";

export function MessagesNoAccess() {
  return (
    <NoAccess
      title={ACCESS_COPY.messages.noAccessTitle}
      description={ACCESS_COPY.messages.noAccessDescription}
    />
  );
}

export default MessagesNoAccess;
