/**
 * @file page.tsx
 * @description Root authenticated route "/": the Today home page (TODAY-1).
 * Requesters and operators are sent on to /requests by TodayPage itself.
 */
import { TodayPage } from "@/features/today/components/TodayPage";

export default function AppPage() {
  return <TodayPage />;
}
