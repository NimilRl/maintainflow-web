/**
 * @file useAuth.ts
 * @description Hook providing access to authentication state and actions.
 * Thin wrapper around authStore adhering to clean-code rules.
 */
import { useAuthStore } from "@/stores/authStore";

export function useAuth() {
  const { user, isAuthenticated, accessToken, setAuth, setTokens, logout } =
    useAuthStore();

  return {
    user,
    isAuthenticated,
    accessToken,
    setAuth,
    setTokens,
    logout,
  };
}

export default useAuth;
