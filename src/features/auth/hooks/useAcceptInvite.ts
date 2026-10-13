/**
 * @file useAcceptInvite.ts
 * @description Hook for the invite-acceptance public route.
 * Reads inviteToken from the URL, accepts the invite, and redirects to login.
 * Field names match AcceptInviteDto from the spec exactly.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { customInstance, ApiError, getErrorMessage } from "@/lib/api/client";

export function useAcceptInvite() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const acceptInvite = async (inviteToken: string, password: string) => {
    setIsLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await customInstance("/api/v1/users/accept-invite", {
        method: "POST",
        body: JSON.stringify({ inviteToken, password }),
      });
      setSuccess(true);
      // Redirect to login after a short delay so the user sees the success message
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setError(
        apiErr?.code === "INVITE_INVALID"
          ? "This invite link has expired or has already been used. Please contact your administrator."
          : apiErr
          ? getErrorMessage(apiErr)
          : "Could not accept invite. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return { acceptInvite, isLoading, error, success };
}

export default useAcceptInvite;
