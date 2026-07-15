"use client";

import { useCallback, useEffect, useState } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { Check, FolderOpen, Info, Minus, Plus, RefreshCw, Sparkles, TerminalSquare, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Switch, Segmented } from "@/components/ui/controls";
import { useToast } from "@/components/ui/toast";

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="bg-card border border-border rounded-lg p-[22px] flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold text-text">{title}</h2>
        {desc && <div className="text-[13px] text-text2 mt-0.5">{desc}</div>}
      </div>
      {children}
    </section>
  );
}

interface SetupStatus {
  claudeCli: boolean;
  libreoffice: boolean;
  careerProfile: boolean;
  resumeWriterSkill: boolean;
  searchesConfig: boolean;
  envKeys: { adzuna: boolean; jsearch: boolean };
  activeProfile: { name: string } | null;
}

function HealthRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm">
      <span
        className={`size-[18px] rounded-full flex items-center justify-center shrink-0 ${
          ok ? "bg-success-soft border border-success-border" : "bg-warn-soft border border-warn-border"
        }`}
        aria-hidden
      >
        {ok ? <Check className="size-3 text-success" /> : <X className="size-3 text-warn" />}
      </span>
      <span className="font-medium text-text">{label}</span>
      <span className={`ml-auto text-xs font-semibold ${ok ? "text-success" : "text-warn"}`}>
        {ok ? "Ready" : "Needs setup"}
      </span>
    </div>
  );
}

interface LinkedinState {
  capturedAt: string | null;
  url: string | null;
  running: boolean;
  lastMessage: string | null;
  lastState: string | null;
  refreshAllowed: boolean;
  nextAllowedAt: string | null;
}

/** The stored résumé — kept for review; replaceable from onboarding. */
function ResumeSection() {
  const [resume, setResume] = useState<{ uploaded: boolean; originalName?: string; uploadedAt?: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/setup/resume")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => {
        if (!cancelled && d) setResume(d);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <Section title="Your résumé" desc="The file you uploaded during setup, stored locally for review.">
      {resume?.uploaded ? (
        <div className="flex items-center gap-2.5 bg-card2 border border-border rounded-lg px-3.5 py-3">
          <FolderOpen className="size-4 text-text2 shrink-0" aria-hidden />
          <span className="flex-1 text-[13px] font-medium text-text truncate">
            {resume.originalName} · uploaded {resume.uploadedAt?.slice(0, 10)}
          </span>
          <a href="/api/setup/resume/file" target="_blank" rel="noreferrer" className="text-xs font-semibold text-accent rounded-sm">
            View
          </a>
        </div>
      ) : (
        <div className="text-[13px] text-text2">
          No résumé uploaded yet — add one from{" "}
          <Link href="/onboarding" className="text-accent font-semibold">guided setup</Link> (or enter your work
          history there instead).
        </div>
      )}
    </Section>
  );
}

/** LinkedIn snapshot status + the monthly-capped refresh trigger. */
function LinkedinSection() {
  const toast = useToast();
  const [li, setLi] = useState<LinkedinState | null>(null);
  const [url, setUrl] = useState("");
  const [starting, setStarting] = useState(false);

  const poll = useCallback(() => {
    fetch("/api/setup/linkedin-import")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d: LinkedinState | null) => {
        if (d) {
          setLi(d);
          setUrl((u) => u || d.url || "");
        }
      });
  }, []);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/setup/linkedin-import")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d: LinkedinState | null) => {
        if (!cancelled && d) {
          setLi(d);
          setUrl((u) => u || d.url || "");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!li?.running) return;
    const t = setInterval(poll, 3000);
    return () => clearInterval(t);
  }, [li?.running, poll]);

  async function refresh() {
    setStarting(true);
    try {
      const res = await fetch("/api/setup/linkedin-import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast({ tone: "warning", title: "Can't refresh yet", description: data.error ?? "Please try again." });
        return;
      }
      toast({ tone: "info", title: "Opening your browser", description: "Sign in with your LinkedIn email + password (not Google)." });
      setTimeout(poll, 1500);
    } finally {
      setStarting(false);
    }
  }

  async function uploadPdf(file: File) {
    setStarting(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/setup/linkedin-import", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { error?: string; chars?: number };
      if (!res.ok) {
        toast({ tone: "danger", title: "Couldn't import that PDF", description: data.error ?? "Please try again." });
        return;
      }
      toast({ tone: "success", title: "LinkedIn PDF imported", description: "No login needed." });
      poll();
    } finally {
      setStarting(false);
    }
  }

  return (
    <Section
      title="LinkedIn snapshot"
      desc="A local capture of your own profile. Use the browser import, or upload LinkedIn's PDF export — whichever works for you."
    >
      <div className="flex items-stretch gap-2">
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.linkedin.com/in/your-handle"
          aria-label="Your LinkedIn profile URL"
          className="flex-1"
        />
        <Button
          variant="secondary"
          onClick={refresh}
          loading={starting || !!li?.running}
          disabled={!!li && !li.refreshAllowed && !li.running}
          className="shrink-0"
        >
          <RefreshCw className="size-[13px]" aria-hidden />
          {li?.capturedAt ? "Refresh snapshot" : "Import now"}
        </Button>
      </div>
      <div aria-live="polite" className="text-xs leading-[18px] text-text2">
        {li?.running && <span className="text-accent font-medium">{li.lastMessage ?? "Importing — check the browser window…"}</span>}
        {!li?.running && li?.capturedAt && <span>Last captured {li.capturedAt.slice(0, 10)}. </span>}
        {!li?.running && li?.lastState === "error" && <span className="text-danger font-medium">Last import failed: {li.lastMessage}. </span>}
        {!li?.running && li && !li.refreshAllowed && <span>Next refresh available {li.nextAllowedAt?.slice(0, 10)} (monthly cap, enforced).</span>}
        {!li?.running && li?.refreshAllowed && li?.capturedAt && <span>Edited your LinkedIn? You can refresh now.</span>}
      </div>
      <div className="border-t border-border pt-3 flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-text">Can&apos;t log in? Upload LinkedIn&apos;s PDF export instead</span>
        <p className="text-xs leading-[18px] text-text2">
          On LinkedIn: open your profile → <b className="font-semibold text-text">More</b> →{" "}
          <b className="font-semibold text-text">Save to PDF</b>, then upload it here. No login, no browser needed.
        </p>
        <input
          type="file"
          accept=".pdf"
          disabled={starting}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadPdf(f);
            e.target.value = "";
          }}
          className="text-sm text-text2 file:mr-3 file:cursor-pointer file:rounded-[7px] file:border file:border-border file:bg-card file:px-3 file:py-2 file:text-xs file:font-semibold file:text-text hover:file:bg-card2"
        />
      </div>
      {li?.capturedAt && (
        <div className="text-xs leading-[18px] text-text2">
          After a refresh, re-run the one-time validation so your career profile stays accurate:{" "}
          <code className="font-mono text-text bg-card2 border border-border rounded-[6px] px-1.5 py-0.5 select-all">
            {'(unset ANTHROPIC_API_KEY; claude -p "$(cat scripts/validate-profile.md)")'}
          </code>
        </div>
      )}
    </Section>
  );
}

export function SettingsScreen({ workspacePath }: { workspacePath: string }) {
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const [health, setHealth] = useState<SetupStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const loadHealth = useCallback(() => {
    setCheckingHealth(true);
    fetch("/api/setup/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setHealth(d))
      .catch(() => {})
      .finally(() => setCheckingHealth(false));
  }, []);
  useEffect(() => {
    // Initial load without the spinner state (no synchronous setState in effects).
    let cancelled = false;
    fetch("/api/setup/status")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => {
        if (!cancelled && d) setHealth(d);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState(3);
  const [notifyDone, setNotifyDone] = useState(false);
  const [notifyFollow, setNotifyFollow] = useState(false);
  const [savedName, setSavedName] = useState(false);

  useEffect(() => {
    fetch("/api/settings").then(async (r) => {
      if (!r.ok) return;
      const d = await r.json();
      setName(d.userName ?? "");
      setGoal(d.dailyGoal ?? 3);
      setNotifyDone(!!d.notifyCompletions);
      setNotifyFollow(!!d.notifyFollowups);
    });
  }, []);

  async function post(body: object): Promise<boolean> {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      return true;
    } catch {
      toast({ tone: "danger", title: "Couldn't save that setting", description: "Please try again." });
      return false;
    }
  }
  function saveGoal(n: number) {
    const v = Math.min(50, Math.max(1, n));
    setGoal(v);
    post({ dailyGoal: v });
  }
  async function saveName() {
    if (await post({ key: "user_name", value: name.trim() })) {
      setSavedName(true);
      setTimeout(() => setSavedName(false), 1500);
    }
  }
  function toggleNotify(key: string, v: boolean, set: (b: boolean) => void) {
    set(v);
    post({ key, value: v ? "1" : "0" });
  }

  const themeVal = theme === "dark" ? "Dark" : theme === "light" ? "Light" : "System";

  return (
    <AppShell active="settings" title="Settings">
      <div className="max-w-[760px] mx-auto flex flex-col gap-5">
        <Section title="Your details">
          <div className="flex items-end gap-3">
            <Field label="Display name" hint="Used in your greeting on Today." className="flex-1">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jordan" />
            </Field>
            <Button variant="secondary" onClick={saveName} aria-live="polite">
              {savedName ? <Check className="size-4 text-success" aria-hidden /> : null}
              {savedName ? "Saved" : "Save"}
            </Button>
          </div>
        </Section>

        <Section title="Job search">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-text" id="goal-label">Daily application goal</div>
              <div className="text-xs text-text2 mt-0.5">How many applications you aim to send each day.</div>
            </div>
            <div className="inline-flex items-center border border-border rounded overflow-hidden" role="group" aria-labelledby="goal-label">
              <button
                onClick={() => saveGoal(goal - 1)}
                aria-label="Decrease daily goal"
                className="w-[34px] h-9 flex items-center justify-center text-text2 hover:bg-card2 cursor-pointer"
              >
                <Minus className="size-[15px]" aria-hidden />
              </button>
              <span className="w-10 text-center text-[15px] font-semibold text-text tabular-nums" aria-live="polite">
                {goal}
              </span>
              <button
                onClick={() => saveGoal(goal + 1)}
                aria-label="Increase daily goal"
                className="w-[34px] h-9 flex items-center justify-center text-text2 border-x border-border hover:bg-card2 cursor-pointer"
              >
                <Plus className="size-[15px]" aria-hidden />
              </button>
            </div>
          </div>
          <div className="flex items-start gap-2.5 bg-card2 border border-border rounded-lg px-3.5 py-3">
            <FolderOpen className="size-4 text-text2 shrink-0 mt-0.5" aria-hidden />
            <div className="text-xs leading-[18px] text-text2">
              Search sources and per-profile criteria live in each{" "}
              <Link href="/profiles" className="text-accent font-semibold">profile</Link>.
            </div>
          </div>
        </Section>

        <Section title="Appearance">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-text">Theme</div>
            <Segmented
              options={["System", "Light", "Dark"] as const}
              value={themeVal}
              onChange={(v) => setTheme(v.toLowerCase())}
              label="Theme"
            />
          </div>
        </Section>

        <Section title="Notifications">
          <Switch checked={notifyDone} onCheckedChange={(v) => toggleNotify("notify_completions", v, setNotifyDone)} label="Notify when Claude finishes a run" />
          <Switch checked={notifyFollow} onCheckedChange={(v) => toggleNotify("notify_followups", v, setNotifyFollow)} label="Remind me about follow-ups due" />
        </Section>

        <Section
          title="How the AI runs"
          desc="JobHQ itself never calls AI. The Scout and the Worker run in Claude Code on your own subscription."
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex items-start gap-2.5 bg-card2 border border-border rounded-lg px-3.5 py-3">
              <TerminalSquare className="size-4 text-text2 shrink-0 mt-0.5" aria-hidden />
              <div className="text-xs leading-[18px] text-text2">
                <b className="font-semibold text-text">Find jobs:</b> run the Scout command shown on the{" "}
                <Link href="/find" className="text-accent font-semibold">Find Jobs</Link> page.
              </div>
            </div>
            <div className="flex items-start gap-2.5 bg-card2 border border-border rounded-lg px-3.5 py-3">
              <TerminalSquare className="size-4 text-text2 shrink-0 mt-0.5" aria-hidden />
              <div className="text-xs leading-[18px] text-text2">
                <b className="font-semibold text-text">Write documents:</b> click Generate on a job, then run the
                Worker command it shows you.
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-text2">
              <Info className="size-3.5 shrink-0 mt-0.5" aria-hidden />
              Requires the Claude Code CLI and a Claude subscription. Nothing is sent anywhere by the app itself.
            </div>
          </div>
        </Section>

        <Section title="Setup health" desc="The same checks onboarding runs — everything the Scout and Worker need.">
          {health ? (
            <div className="flex flex-col gap-2.5" aria-live="polite">
              <HealthRow ok={health.claudeCli} label="Claude Code CLI installed" />
              <HealthRow ok={health.careerProfile} label="Career profile (profile/career-profile.md)" />
              <HealthRow ok={!!health.activeProfile} label={`Active search profile${health.activeProfile ? `: ${health.activeProfile.name}` : ""}`} />
              <HealthRow ok={health.searchesConfig} label="Fetcher config (scout/searches.json)" />
              <HealthRow ok={health.envKeys.adzuna || health.envKeys.jsearch} label="Job-API keys (optional)" />
              <HealthRow ok={health.resumeWriterSkill} label="resume-writer skill (recommended)" />
              <HealthRow ok={health.libreoffice} label="LibreOffice for PDFs (optional)" />
            </div>
          ) : (
            <div className="text-sm text-text2">Checking…</div>
          )}
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" onClick={loadHealth} loading={checkingHealth}>
              <RefreshCw className="size-[13px]" aria-hidden />
              Check again
            </Button>
            <Link href="/onboarding" className="text-[13px] font-semibold text-accent rounded-sm">
              Re-run guided setup
            </Link>
          </div>
        </Section>

        <ResumeSection />

        <LinkedinSection />

        <Section title="Your data" desc="Everything JobHQ creates stays on your computer.">
          <div className="flex items-center gap-2.5 bg-card2 border border-border rounded-lg px-3.5 py-3">
            <FolderOpen className="size-4 text-text2 shrink-0" aria-hidden />
            <span className="flex-1 text-[13px] font-mono text-text2 truncate">{workspacePath}</span>
          </div>
          <div className="text-xs text-text2">
            Your database is <code className="font-mono">data/jobs.db</code> and generated documents live in{" "}
            <code className="font-mono">applications/</code>. Back up by copying the folder.
          </div>
        </Section>

        <div className="flex items-center gap-2 text-xs text-text2 px-1">
          <Sparkles className="size-3.5" aria-hidden />
          JobHQ — local-first, open source.
        </div>
      </div>
    </AppShell>
  );
}
