import { redirect } from "next/navigation";

/** Alias for the authenticated home dashboard. */
export default function DashboardAliasPage() {
  redirect("/home");
}
