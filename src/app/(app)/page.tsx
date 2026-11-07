/**
 * @file page.tsx
 * @description Root authenticated landing route. Redirects to the central role-based Dashboard.
 */
import { redirect } from "next/navigation";

export default function AppPage() {
  redirect("/dashboard");
}
