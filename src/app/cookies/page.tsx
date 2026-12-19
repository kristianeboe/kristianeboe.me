import { CookieSettingsPage } from "@/components/analytics/CookieSettingsDialog";

export const metadata = { title: "Cookie settings", robots: { index: false } };

export default function CookiesPage() {
  return <CookieSettingsPage />;
}
