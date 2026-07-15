"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, FolderSearch, Plus, SlidersHorizontal } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface ProfileLite {
  id: string;
  name: string;
  jobCount: number;
  isActive: boolean;
}

/** Global active-profile switcher for the app shell top bar. */
export function ProfileSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const menuId = useId();
  const [profiles, setProfiles] = useState<ProfileLite[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/profiles").catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      setProfiles(data.profiles ?? []);
    }
  }, []);
  // Re-fetch on every navigation so newly created/edited profiles always show.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/profiles")
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((data) => {
        if (!cancelled && data) setProfiles(data.profiles ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const items = menuRef.current
          ? Array.from(menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]'))
          : [];
        if (items.length === 0) return;
        const i = items.indexOf(document.activeElement as HTMLElement);
        const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[next]?.focus();
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      menuRef.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]')?.focus();
    }
  }, [open]);

  const active = profiles.find((p) => p.isActive);

  async function activate(id: string, name: string) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/profiles/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "activate" }),
      });
      if (!res.ok) throw new Error();
      await load();
      setOpen(false);
      triggerRef.current?.focus();
      toast({ tone: "success", title: `Switched to ${name}` });
      router.refresh();
    } catch {
      toast({ tone: "danger", title: "Couldn't switch profiles", description: "Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex items-center" ref={ref}>
      <button
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className="inline-flex items-center gap-2 bg-card border border-border rounded px-[11px] py-[7px] cursor-pointer hover:border-accent"
      >
        <span className="text-[13px] font-medium text-text2">Active profile</span>
        <span className="size-[7px] rounded-full bg-accent" aria-hidden />
        <span className="text-[13px] font-semibold text-text">{active?.name ?? "No profile"}</span>
        <ChevronDown className="size-[15px] text-text2" aria-hidden />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Switch profile"
          className="absolute right-0 top-full mt-2 w-72 bg-card border border-border rounded-lg shadow-[var(--shadow-lg)] z-50 p-1.5"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text2" aria-hidden>
            Switch profile
          </div>
          {profiles.map((p) => (
            <button
              key={p.id}
              role="menuitemradio"
              aria-checked={p.isActive}
              onClick={() => activate(p.id, p.name)}
              className={cn(
                "w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-left hover:bg-card2 cursor-pointer",
                p.isActive && "bg-accent-soft"
              )}
            >
              <FolderSearch className={cn("size-4 shrink-0", p.isActive ? "text-accent" : "text-text2")} aria-hidden />
              <span className={cn("flex-1 text-sm font-medium", p.isActive ? "text-accent" : "text-text")}>
                {p.name}
              </span>
              <span className="text-xs text-text2 tabular-nums" aria-label={`${p.jobCount} jobs`}>
                {p.jobCount}
              </span>
              {p.isActive && <Check className="size-4 text-accent" aria-hidden />}
            </button>
          ))}
          <div className="h-px bg-border my-1.5" aria-hidden />
          <Link
            href="/profiles"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded text-sm font-medium text-text2 hover:bg-card2 hover:text-text"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Manage profiles
          </Link>
          <Link
            href="/profiles?new=1"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded text-sm font-medium text-text2 hover:bg-card2 hover:text-text"
          >
            <Plus className="size-4" aria-hidden />
            New profile
          </Link>
        </div>
      )}
    </div>
  );
}
