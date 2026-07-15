import type { Metadata } from "next";
import { SettingsScreen } from "@/components/screens/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsScreen workspacePath={process.cwd()} />;
}
