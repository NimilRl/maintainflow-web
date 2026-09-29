/**
 * @file page.tsx
 * @description Root authenticated landing route. Redirects to the central Work Orders page.
 */
import { redirect } from "next/navigation";

export default function AppPage() {
  redirect("/work-orders");
}
