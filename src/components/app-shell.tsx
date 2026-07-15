import Link from "next/link";
import { FileText, FolderSearch, Home, List, Lock, Search, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfileSwitcher } from "@/components/profile-switcher";

const NAV = [
  { key: "today", label: "Today", icon: Home, href: "/" },
  { key: "jobs", label: "Jobs", icon: List, href: "/jobs" },
  { key: "find", label: "Find Jobs", icon: Search, href: "/find" },
  { key: "profiles", label: "Profiles", icon: FolderSearch, href: "/profiles" },
  { key: "resume", label: "Documents", icon: FileText, href: "/resume" },
  { key: "settings", label: "Settings", icon: Settings, href: "/settings" },
] as const;

export type NavKey = (typeof NAV)[number]["key"];

/**
 * The main application frame: full-height sidebar (brand, nav, local-first
 * status) + a top bar (page title + actions) over a scrolling content area.
 */
export function AppShell({
  active,
  title,
  actions,
  hideProfileSwitcher,
  children,
  className,
}: {
  active: NavKey;
  /** A string renders as the page title (h1); a node (e.g. a breadcrumb) renders as-is. */
  title: React.ReactNode;
  actions?: React.ReactNode;
  /** Hide the global active-profile switcher (e.g. on screens that show their own). */
  hideProfileSwitcher?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("h-full flex bg-bg text-text font-sans overflow-hidden", className)}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="w-60 shrink-0 bg-card border-r border-border flex flex-col px-3 py-4">
        <Link href="/" className="flex items-center gap-2.5 px-2 pt-2 pb-[18px] rounded">
          {/* Brand mark (transparent PNG) + text wordmark, so the name follows the theme. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/jobhq-mark.png" alt="" width={30} height={30} aria-hidden />
          <span className="text-base font-semibold text-text">JobHQ</span>
        </Link>
        <nav className="flex flex-col gap-[3px]" aria-label="Primary">
          {NAV.map(({ key, label, icon: Icon, href }) => (
            <Link
              key={key}
              href={href}
              aria-current={key === active ? "page" : undefined}
              className={cn(
                "flex items-center gap-[11px] px-3 py-[9px] rounded text-sm",
                key === active
                  ? "bg-accent-soft text-accent font-semibold"
                  : "text-text2 font-medium cursor-pointer hover:bg-card2 hover:text-text"
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2.5">
          {/* Honest status: the app is local-first; it makes no connection claims. */}
          <div role="status" className="flex items-center gap-[9px] bg-card border border-border rounded-full px-3 py-2">
            <Lock className="size-3.5 text-success shrink-0" aria-hidden />
            <span className="text-[13px] font-semibold text-text flex-1 text-left">Local-first</span>
            <span className="text-[11px] text-text2">data stays here</span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-15 shrink-0 border-b border-border bg-card flex items-center justify-between px-7">
          {typeof title === "string" ? (
            <h1 className="text-lg font-semibold text-text">{title}</h1>
          ) : (
            title
          )}
          <div className="flex items-center gap-3">
            {!hideProfileSwitcher && <ProfileSwitcher />}
            {actions && <div className="flex items-center gap-2.5">{actions}</div>}
          </div>
        </header>
        <main id="main" className="flex-1 overflow-auto p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
