"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  CalendarDays,
  Check,
  FileText,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Switch, Segmented } from "@/components/ui/controls";
import { WizardStepper } from "@/components/ui/stepper";
import { useToast } from "@/components/ui/toast";

const STEPS = [
  "Welcome",
  "Connect Claude",
  "Agents & models",
  "Your background",
  "Your first search",
  "Job sources",
  "Connectors",
  "Ready",
];

interface SetupStatus {
  claudeCli: boolean;
  libreoffice: boolean;
  careerProfile: boolean;
  resumeWriterSkill: boolean;
  searchesConfig: boolean;
  envKeys: { adzuna: boolean; jsearch: boolean };
  activeProfile: { name: string; hasCriteria: boolean } | null;
  onboardingComplete: boolean;
}

/* ---------- small shared pieces ---------- */

function CheckRow({ ok, label, fix }: { ok: boolean; label: string; fix?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 border border-border rounded-[10px] px-4 py-3 bg-card">
      <span
        className={`size-[22px] rounded-full flex items-center justify-center shrink-0 mt-px ${
          ok ? "bg-success-soft border border-success-border" : "bg-warn-soft border border-warn-border"
        }`}
        aria-hidden
      >
        {ok ? <Check className="size-3.5 text-success" /> : <X className="size-3.5 text-warn" />}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-text">{label}</div>
        {!ok && fix && <div className="text-[13px] leading-5 text-text2 mt-1">{fix}</div>}
      </div>
      <span className={`text-xs font-semibold ${ok ? "text-success" : "text-warn"}`}>{ok ? "Ready" : "Needs setup"}</span>
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <code className="inline-block text-xs font-mono text-text bg-card2 border border-border rounded-[6px] px-2 py-1 my-0.5 select-all">
      {children}
    </code>
  );
}

type ModelChoice = "same" | "recommended" | "custom";

function ModelPicker({
  agent,
  description,
  recommended,
  recommendedWhy,
  choice,
  custom,
  onChoice,
  onCustom,
}: {
  agent: string;
  description: string;
  recommended: string;
  recommendedWhy: string;
  choice: ModelChoice;
  custom: string;
  onChoice: (c: ModelChoice) => void;
  onCustom: (v: string) => void;
}) {
  const options: { key: ModelChoice; label: string; desc: string }[] = [
    { key: "same", label: "Same as orchestrator", desc: "Use whatever model your Claude Code session defaults to." },
    { key: "recommended", label: `Recommended: ${recommended}`, desc: recommendedWhy },
    { key: "custom", label: "Another Claude model", desc: "Enter any Claude Code model id or alias." },
  ];
  return (
    <fieldset className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-3">
      <legend className="sr-only">{agent} model</legend>
      <div>
        <div className="text-[15px] font-semibold text-text">{agent}</div>
        <div className="text-[13px] leading-5 text-text2 mt-0.5">{description}</div>
      </div>
      <div className="flex flex-col gap-2">
        {options.map((o) => (
          <label
            key={o.key}
            className={`flex items-start gap-3 border rounded-[10px] px-3.5 py-3 cursor-pointer ${
              choice === o.key ? "border-accent-border bg-accent-soft" : "border-border hover:bg-card2"
            }`}
          >
            <input
              type="radio"
              name={`model-${agent}`}
              checked={choice === o.key}
              onChange={() => onChoice(o.key)}
              className="mt-1 accent-[var(--accent)]"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-text">{o.label}</span>
              <span className="text-xs leading-[18px] text-text2">{o.desc}</span>
            </span>
          </label>
        ))}
        {choice === "custom" && (
          <Field label={`${agent} model id`} hint='e.g. "sonnet", "opus", "haiku", or a full model id.'>
            <Input value={custom} onChange={(e) => onCustom(e.target.value)} placeholder="sonnet" />
          </Field>
        )}
      </div>
    </fieldset>
  );
}

/* ---------- the wizard ---------- */

export function OnboardingWizard({ initialStatus }: { initialStatus: SetupStatus }) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<SetupStatus>(initialStatus);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);

  // Step 2 — models
  const [scoutChoice, setScoutChoice] = useState<ModelChoice>("same");
  const [scoutCustom, setScoutCustom] = useState("");
  const [workerChoice, setWorkerChoice] = useState<ModelChoice>("same");
  const [workerCustom, setWorkerCustom] = useState("");

  // Step 3 — identity / background
  const [id, setId] = useState({
    name: "", email: "", phone: "", location: "", linkedin: "", github: "",
    targetRoles: "", seniority: "", compFloor: "", locationRules: "",
    summary: "", experience: "", skills: "", education: "",
  });

  // Step 3 — résumé: upload a file, or enter work history by hand.
  const [resumeMode, setResumeMode] = useState<"Upload a résumé" | "No résumé — enter history">("Upload a résumé");
  const [resume, setResume] = useState<{ uploaded: boolean; originalName?: string; uploadedAt?: string; hasText?: boolean } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [gdocUrl, setGdocUrl] = useState("");
  const emptyEntry = { title: "", employer: "", location: "", startDate: "", endDate: "", current: false, summary: "" };
  const [history, setHistory] = useState([{ ...emptyEntry }]);

  const pollResume = useCallback(() => {
    fetch("/api/setup/resume")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => d && setResume(d));
  }, []);
  useEffect(() => {
    pollResume();
  }, [pollResume]);

  async function uploadResumeFile(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/setup/resume", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { error?: string; hasText?: boolean };
      if (!res.ok) {
        toast({ tone: "danger", title: "Upload failed", description: data.error ?? "Please try again." });
        return;
      }
      toast({
        tone: "success",
        title: "Résumé uploaded",
        description: data.hasText
          ? "Text extracted — it becomes part of your career profile."
          : "Stored. Text extraction wasn't possible; Claude will read the file directly.",
      });
      pollResume();
    } finally {
      setUploading(false);
    }
  }

  async function importGoogleDoc() {
    if (!gdocUrl.trim()) return;
    setUploading(true);
    try {
      const res = await fetch("/api/setup/resume", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ googleDocUrl: gdocUrl.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast({ tone: "warning", title: "Couldn't import the Google Doc", description: data.error });
        return;
      }
      toast({ tone: "success", title: "Google Doc imported", description: "Stored as your résumé." });
      setGdocUrl("");
      pollResume();
    } finally {
      setUploading(false);
    }
  }

  // Step 3 — LinkedIn browser import
  const [liUrl, setLiUrl] = useState("");
  const [li, setLi] = useState<{
    capturedAt: string | null;
    running: boolean;
    lastMessage: string | null;
    lastState: string | null;
    refreshAllowed: boolean;
    nextAllowedAt: string | null;
  } | null>(null);

  const pollLi = useCallback(() => {
    fetch("/api/setup/linkedin-import")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => d && setLi(d));
  }, []);
  useEffect(() => {
    pollLi();
  }, [pollLi]);
  useEffect(() => {
    if (!li?.running) return;
    const t = setInterval(pollLi, 3000);
    return () => clearInterval(t);
  }, [li?.running, pollLi]);

  async function startLinkedinImport() {
    if (!liUrl.trim()) {
      toast({ tone: "warning", title: "Enter your LinkedIn profile URL", description: "It looks like linkedin.com/in/your-handle" });
      return;
    }
    const ok = await post("/api/setup/linkedin-import", { url: liUrl.trim() });
    if (ok) {
      toast({ tone: "info", title: "Opening your browser", description: "Sign in with your LinkedIn email + password (not Google) — the capture continues automatically." });
      setTimeout(pollLi, 1500);
    }
  }

  const [uploadingLi, setUploadingLi] = useState(false);
  async function uploadLinkedinPdf(file: File) {
    setUploadingLi(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/setup/linkedin-import", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { error?: string; chars?: number };
      if (!res.ok) {
        toast({ tone: "danger", title: "Couldn't import that PDF", description: data.error ?? "Please try again." });
        return;
      }
      toast({ tone: "success", title: "LinkedIn PDF imported", description: `Captured ${data.chars?.toLocaleString() ?? "your"} characters — no login needed.` });
      pollLi();
    } finally {
      setUploadingLi(false);
    }
  }

  // Step 4 — first search
  const [search, setSearch] = useState({ profileName: "My Search", titles: "", keywords: "", compMin: "", remote: true });

  // Step 5 — keys
  const [keys, setKeys] = useState({ ADZUNA_APP_ID: "", ADZUNA_APP_KEY: "", RAPIDAPI_KEY: "" });

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/setup/status");
      if (res.ok) setStatus(await res.json());
    } finally {
      setChecking(false);
    }
  }, []);

  const [installingSkill, setInstallingSkill] = useState(false);
  async function installSkill() {
    setInstallingSkill(true);
    try {
      const res = await fetch("/api/setup/install-skill", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { error?: string; alreadyPresent?: boolean };
      if (!res.ok) {
        toast({ tone: "danger", title: "Couldn't install the skill", description: data.error ?? "Please try again." });
        return;
      }
      toast({
        tone: "success",
        title: data.alreadyPresent ? "Skill already installed" : "resume-writer skill installed",
        description: data.alreadyPresent ? "Your existing copy was left untouched." : "Claude will use it for every résumé.",
      });
      await refresh();
    } finally {
      setInstallingSkill(false);
    }
  }
  useEffect(() => {
    // Focus the heading on step change so screen readers announce progress.
    document.getElementById("onboarding-step-title")?.focus();
  }, [step]);

  async function post(url: string, body: object): Promise<boolean> {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast({ tone: "danger", title: "Couldn't save", description: data.error ?? "Please try again." });
        return false;
      }
      return true;
    } catch {
      toast({ tone: "danger", title: "Couldn't save", description: "Please try again." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

  async function saveIdentity(): Promise<boolean> {
    if (!id.name.trim()) {
      toast({ tone: "warning", title: "Your name is required", description: "It goes on your résumé." });
      return false;
    }
    const entries = history.filter((e) => e.title.trim() || e.employer.trim());
    if (resumeMode === "No résumé — enter history" && entries.length === 0) {
      toast({ tone: "warning", title: "Add at least one role", description: "Title and employer are the minimum." });
      return false;
    }
    if (resumeMode === "Upload a résumé" && !resume?.uploaded) {
      toast({
        tone: "info",
        title: "No résumé uploaded yet",
        description: "You can continue — upload one later from this step, or switch to entering your history.",
      });
    }
    const ok = await post("/api/setup/career-profile", {
      ...id,
      compFloor: id.compFloor.trim(),
      dealBreakers: "",
      workHistory: entries,
    });
    if (ok) await refresh();
    return ok;
  }

  async function saveSearch(): Promise<boolean> {
    const titles = list(search.titles);
    if (titles.length === 0) {
      toast({ tone: "warning", title: "Add at least one target title", description: "e.g. Registered Nurse, Paralegal, Frontend Engineer" });
      return false;
    }
    const profOk = await post("/api/profiles", {
      name: search.profileName.trim() || "My Search",
      careerDirection: id.targetRoles || undefined,
      makeActive: true,
      criteria: {
        roleIncludes: titles,
        queries: list(search.keywords),
        compMin: search.compMin ? Number(search.compMin) : undefined,
        remote: search.remote,
      },
    });
    if (!profOk) return false;
    const searchOk = await post("/api/setup/searches", {
      targetTitles: titles,
      keywords: list(search.keywords),
      remote: search.remote,
    });
    if (searchOk) await refresh();
    return searchOk;
  }

  async function saveKeys(): Promise<boolean> {
    const any = Object.values(keys).some((v) => v.trim());
    if (!any) return true; // optional step
    const ok = await post("/api/setup/env", keys);
    if (ok) {
      toast({ tone: "success", title: "Keys saved to .env", description: "They stay on this machine." });
      await refresh();
    }
    return ok;
  }

  async function finish() {
    const scoutModel = scoutChoice === "same" ? "" : scoutChoice === "recommended" ? "sonnet" : scoutCustom.trim();
    const workerModel = workerChoice === "same" ? "" : workerChoice === "recommended" ? "opus" : workerCustom.trim();
    const ok = await post("/api/setup/complete", { scoutModel, workerModel });
    if (ok) {
      toast({ tone: "success", title: "You're all set", description: "Welcome to JobHQ." });
      router.push("/");
      router.refresh();
    }
  }

  async function next() {
    if (step === 3 && !(await saveIdentity())) return;
    if (step === 4 && !(await saveSearch())) return;
    if (step === 5 && !(await saveKeys())) return;
    if (step === STEPS.length - 1) {
      await finish();
      return;
    }
    setStep((s) => s + 1);
  }

  const idField = (key: keyof typeof id, label: string, hint?: string, placeholder?: string) => (
    <Field label={label} hint={hint}>
      <Input value={id[key]} onChange={(e) => setId({ ...id, [key]: e.target.value })} placeholder={placeholder} />
    </Field>
  );

  return (
    <div className="min-h-full bg-bg text-text font-sans">
      <div className="max-w-[1060px] mx-auto px-6 py-10 flex flex-col lg:flex-row gap-8 items-start">
        <div className="shrink-0 flex flex-col gap-5">
          <div className="flex items-center gap-2.5 px-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/jobhq-mark.png" alt="" width={34} height={34} aria-hidden />
            <span className="text-lg font-semibold text-text">JobHQ</span>
          </div>
          <nav aria-label="Setup progress">
            <WizardStepper steps={STEPS} current={step} />
          </nav>
          <div className="flex items-center gap-2 text-xs text-text2 px-1 max-w-[260px]">
            <Lock className="size-3.5 shrink-0" aria-hidden />
            Everything you enter stays on this computer. There is no JobHQ server and no account.
          </div>
        </div>

        <main className="flex-1 min-w-0 flex flex-col gap-5" aria-live="polite">
          <h1 id="onboarding-step-title" tabIndex={-1} className="text-[26px] leading-8 font-semibold text-text [&:focus-visible]:outline-none">
            {step === 0 && "Welcome to JobHQ"}
            {step === 1 && "Connect Claude — your orchestrator"}
            {step === 2 && "Choose a model for each agent"}
            {step === 3 && "Tell JobHQ who you are"}
            {step === 4 && "Set up your first search"}
            {step === 5 && "Job sources (optional)"}
            {step === 6 && "Email & calendar connectors (optional)"}
            {step === 7 && "You're ready"}
          </h1>

          {step === 0 && (
            <div className="flex flex-col gap-4 max-w-[560px]">
              <p className="text-[15px] leading-[23px] text-text2">
                JobHQ is your private, AI-powered job-search command center. It finds roles worth applying to, scores
                how well they fit <b className="font-semibold text-text">you</b>, writes tailored résumés and cover
                letters, and coaches you through every application — while all your data stays on this computer.
              </p>
              <div className="flex flex-col gap-2.5">
                {[
                  { icon: Search, text: "The Scout finds and scores jobs from compliant job APIs — any industry, any role." },
                  { icon: FileText, text: "The Worker writes a tailored résumé and cover letter for each role you pursue." },
                  { icon: ShieldCheck, text: "Nothing is ever submitted or sent automatically. You review everything." },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-start gap-3 bg-card border border-border rounded-[10px] px-4 py-3">
                    <Icon className="size-[18px] text-accent shrink-0 mt-0.5" aria-hidden />
                    <span className="text-sm leading-[21px] text-text2">{text}</span>
                  </div>
                ))}
              </div>
              <p className="text-[13px] leading-5 text-text2">
                Setup takes about five minutes. You can change everything later in Settings and Profiles.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-4 max-w-[620px]">
              <p className="text-[15px] leading-[23px] text-text2">
                The thinking is done by <b className="font-semibold text-text">Claude Code</b> running on your own
                Claude subscription — the orchestrator brain. The app itself never calls any AI service, so there is
                no per-use bill and your data isn&apos;t sent to a JobHQ server (there isn&apos;t one).
              </p>
              <div className="flex flex-col gap-2.5">
                <CheckRow
                  ok={status.claudeCli}
                  label="Claude Code CLI installed"
                  fix={
                    <>
                      Install it, then sign in with your Claude Pro/Max account:
                      <br />
                      <Code>npm install -g @anthropic-ai/claude-code</Code>
                      <br />
                      <Code>claude</Code> (first run walks you through login)
                    </>
                  }
                />
                <CheckRow
                  ok={status.resumeWriterSkill}
                  label="resume-writer skill (the résumé template Claude writes with)"
                  fix={
                    <span className="flex flex-col gap-2 items-start">
                      <span>
                        This skill ships with JobHQ — one click copies it into your Claude setup
                        (<Code>~/.claude/skills/resume-writer</Code>). It&apos;s also installed
                        automatically when you finish this wizard.
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={installingSkill}
                        onClick={installSkill}
                      >
                        Install it now
                      </Button>
                    </span>
                  }
                />
                <CheckRow
                  ok={status.libreoffice}
                  label="LibreOffice installed (turns résumés into PDFs)"
                  fix={
                    <>
                      Free download at <a href="https://www.libreoffice.org/download/" target="_blank" rel="noreferrer" className="text-accent font-semibold">libreoffice.org/download</a>.
                      Documents still generate as .docx without it.
                    </>
                  }
                />
              </div>
              <div className="flex items-center gap-2.5">
                <Button variant="secondary" size="sm" onClick={refresh} loading={checking}>
                  <RefreshCw className="size-[13px]" aria-hidden />
                  Check again
                </Button>
                {!status.claudeCli && (
                  <span className="text-xs text-text2">You can continue and install Claude Code later.</span>
                )}
              </div>
              <div className="flex items-start gap-2.5 bg-card2 border border-border rounded-[10px] px-4 py-3 text-[13px] leading-5 text-text2">
                <Bot className="size-4 shrink-0 mt-0.5 text-text2" aria-hidden />
                <span>
                  <b className="font-semibold text-text">Other AI providers?</b> JobHQ&apos;s engine is Claude Code, so
                  the agents run Claude models. OpenAI/Gemini keys aren&apos;t used anywhere — honestly, plugging them
                  in isn&apos;t supported in this release.
                </span>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4 max-w-[620px]">
              <p className="text-[15px] leading-[23px] text-text2">
                JobHQ has two agents. Each can use the same model as your Claude Code default, or its own.
              </p>
              <ModelPicker
                agent="The Scout (finds & scores jobs)"
                description="Runs often over many postings — speed and cost matter more than prose."
                recommended="sonnet"
                recommendedWhy="Fast and economical for high-volume scoring; plenty smart for fit judgments."
                choice={scoutChoice}
                custom={scoutCustom}
                onChoice={setScoutChoice}
                onCustom={setScoutCustom}
              />
              <ModelPicker
                agent="The Worker (writes your documents)"
                description="Writes the résumés and cover letters a hiring manager will actually read."
                recommended="opus"
                recommendedWhy="The strongest writing quality — worth it for documents that represent you."
                choice={workerChoice}
                custom={workerCustom}
                onChoice={setWorkerChoice}
                onCustom={setWorkerCustom}
              />
              <p className="text-xs text-text2">
                Both use your Claude subscription and account — no extra keys. Change anytime in Settings.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4 max-w-[620px]">
              <p className="text-[15px] leading-[23px] text-text2">
                This builds your <b className="font-semibold text-text">career profile</b> — the single honest source
                the Scout scores against and the Worker writes from. Upload your résumé (or enter your work history)
                and import your LinkedIn below; the more real detail, the better the documents.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {idField("name", "Full name")}
                {idField("email", "Email")}
                {idField("phone", "Phone")}
                {idField("location", "Location", undefined, "City, ST")}
                {idField("linkedin", "LinkedIn", undefined, "linkedin.com/in/you")}
                {idField("github", "GitHub / portfolio (optional)")}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {idField("targetRoles", "Target roles", "Any industry — e.g. Paralegal, ICU Nurse, Frontend Engineer")}
                {idField("seniority", "Seniority (honest)", undefined, "e.g. 6 years, senior IC")}
                {idField("compFloor", "Compensation floor", undefined, "e.g. $90k")}
                {idField("locationRules", "Location rules", undefined, "e.g. remote only; onsite near Springfield OK")}
              </div>
              <Field label="Short professional summary" hint="3–5 sentences in your own voice.">
                <Textarea value={id.summary} onChange={(e) => setId({ ...id, summary: e.target.value })} className="min-h-20" />
              </Field>
              <div className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-sm font-semibold text-text">Your résumé</span>
                  <Segmented
                    options={["Upload a résumé", "No résumé — enter history"] as const}
                    value={resumeMode}
                    onChange={setResumeMode}
                    label="Résumé source"
                  />
                </div>

                {resumeMode === "Upload a résumé" ? (
                  <div className="flex flex-col gap-3">
                    {resume?.uploaded && (
                      <div className="flex items-center gap-2.5 bg-success-soft border border-success-border rounded-[10px] px-3.5 py-2.5">
                        <Check className="size-4 text-success shrink-0" aria-hidden />
                        <span className="flex-1 text-[13px] font-medium text-text truncate">
                          {resume.originalName} · uploaded {resume.uploadedAt?.slice(0, 10)}
                          {resume.hasText === false && " (text extraction unavailable — Claude reads the file directly)"}
                        </span>
                        <a
                          href="/api/setup/resume/file"
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-accent whitespace-nowrap rounded-sm"
                        >
                          View
                        </a>
                      </div>
                    )}
                    <Field
                      label={resume?.uploaded ? "Replace the file (PDF, DOC, or DOCX)" : "Upload your résumé (PDF, DOC, or DOCX)"}
                      hint="Stored locally in profile/resume/ so you can review it anytime."
                    >
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        disabled={uploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) uploadResumeFile(f);
                          e.target.value = "";
                        }}
                        className="text-sm text-text2 file:mr-3 file:cursor-pointer file:rounded-[7px] file:border file:border-border file:bg-card file:px-3 file:py-2 file:text-xs file:font-semibold file:text-text hover:file:bg-card2"
                      />
                    </Field>
                    <div className="flex items-stretch gap-2">
                      <Input
                        value={gdocUrl}
                        onChange={(e) => setGdocUrl(e.target.value)}
                        placeholder="…or paste a Google Doc link (must be link-shared)"
                        aria-label="Google Doc link"
                        className="flex-1"
                      />
                      <Button variant="secondary" size="sm" onClick={importGoogleDoc} loading={uploading} className="shrink-0">
                        Import
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3.5">
                    <p className="text-[13px] leading-5 text-text2">
                      No résumé? No problem — list your roles and Claude builds your documents from this history.
                    </p>
                    {history.map((e, i) => (
                      <fieldset key={i} className="border border-border rounded-[10px] p-3.5 flex flex-col gap-3">
                        <legend className="text-xs font-semibold text-text2 px-1">Role {i + 1}</legend>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <Field label="Job title">
                            <Input
                              value={e.title}
                              onChange={(ev) => setHistory(history.map((x, j) => (j === i ? { ...x, title: ev.target.value } : x)))}
                              placeholder="e.g. Store Manager"
                            />
                          </Field>
                          <Field label="Employer">
                            <Input
                              value={e.employer}
                              onChange={(ev) => setHistory(history.map((x, j) => (j === i ? { ...x, employer: ev.target.value } : x)))}
                              placeholder="e.g. Acme Retail"
                            />
                          </Field>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 items-end">
                          <Field label="Start">
                            <Input
                              type="month"
                              value={e.startDate}
                              onChange={(ev) => setHistory(history.map((x, j) => (j === i ? { ...x, startDate: ev.target.value } : x)))}
                            />
                          </Field>
                          <Field label="End">
                            <Input
                              type="month"
                              value={e.endDate}
                              disabled={e.current}
                              onChange={(ev) => setHistory(history.map((x, j) => (j === i ? { ...x, endDate: ev.target.value } : x)))}
                            />
                          </Field>
                          <Switch
                            checked={e.current}
                            onCheckedChange={(v) => setHistory(history.map((x, j) => (j === i ? { ...x, current: v } : x)))}
                            label="I work here now"
                          />
                        </div>
                        <Field label="Responsibilities & accomplishments" hint="What you did and what you're proud of — real facts only.">
                          <Textarea
                            value={e.summary}
                            onChange={(ev) => setHistory(history.map((x, j) => (j === i ? { ...x, summary: ev.target.value } : x)))}
                            className="min-h-20"
                          />
                        </Field>
                        {history.length > 1 && (
                          <div>
                            <Button variant="ghost" size="sm" onClick={() => setHistory(history.filter((_, j) => j !== i))}>
                              Remove this role
                            </Button>
                          </div>
                        )}
                      </fieldset>
                    ))}
                    <div>
                      <Button variant="secondary" size="sm" onClick={() => setHistory([...history, { ...emptyEntry }])}>
                        + Add another role
                      </Button>
                    </div>
                  </div>
                )}
              </div>
              <div className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-text">Import your LinkedIn profile (optional)</span>
                  {li?.capturedAt && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success bg-success-soft border border-success-border rounded-full px-2.5 py-0.5">
                      <Check className="size-3" aria-hidden />
                      Imported {li.capturedAt.slice(0, 10)}
                    </span>
                  )}
                </div>
                <p className="text-[13px] leading-5 text-text2">
                  JobHQ opens <b className="font-semibold text-text">your own browser window</b> (with your own
                  LinkedIn login), captures a snapshot of your profile — headline, about, experience, skills — and
                  saves it locally. One page, one capture, and refreshes are capped at{" "}
                  <b className="font-semibold text-text">once a month</b>.
                </p>
                <div className="flex items-stretch gap-2">
                  <Input
                    value={liUrl}
                    onChange={(e) => setLiUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/your-handle"
                    aria-label="Your LinkedIn profile URL"
                    className="flex-1"
                  />
                  <Button
                    variant="secondary"
                    onClick={startLinkedinImport}
                    loading={busy || li?.running}
                    disabled={li ? !li.refreshAllowed && !li.running : false}
                    className="shrink-0"
                  >
                    {li?.capturedAt ? "Refresh snapshot" : "Open browser & import"}
                  </Button>
                </div>
                <div aria-live="polite" className="text-xs leading-[18px] text-text2">
                  {li?.running && (
                    <span className="text-accent font-medium">{li.lastMessage ?? "Importing — check the browser window…"}</span>
                  )}
                  {!li?.running && li?.lastState === "error" && (
                    <span className="text-danger font-medium">Import failed: {li.lastMessage}</span>
                  )}
                  {!li?.running && li && !li.refreshAllowed && (
                    <span>Next refresh available {li.nextAllowedAt?.slice(0, 10)} (monthly cap).</span>
                  )}
                  <span className="block mt-1">
                    In the window, sign in with your <b className="font-semibold text-text">LinkedIn email and
                    password</b> — not &quot;Continue with Google&quot; (Google blocks sign-in in automated windows).
                  </span>
                </div>

                <div className="border-t border-border pt-3 flex flex-col gap-2">
                  <span className="text-[13px] font-semibold text-text">Can&apos;t log in, or hit a security warning? Upload a PDF instead — always works</span>
                  <p className="text-xs leading-[18px] text-text2">
                    On LinkedIn (in your normal browser), open <b className="font-semibold text-text">your profile</b> →{" "}
                    <b className="font-semibold text-text">More</b> → <b className="font-semibold text-text">Save to
                    PDF</b>. Then upload that file here — no login needed, and it captures the same information.
                  </p>
                  <input
                    type="file"
                    accept=".pdf"
                    disabled={uploadingLi}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadLinkedinPdf(f);
                      e.target.value = "";
                    }}
                    className="text-sm text-text2 file:mr-3 file:cursor-pointer file:rounded-[7px] file:border file:border-border file:bg-card file:px-3 file:py-2 file:text-xs file:font-semibold file:text-text hover:file:bg-card2"
                  />
                </div>
              </div>
              <p className="text-xs text-text2">
                Saved to <Code>profile/career-profile.md</Code> on this computer — edit it anytime.
              </p>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-4 max-w-[620px]">
              <p className="text-[15px] leading-[23px] text-text2">
                A <b className="font-semibold text-text">search profile</b> tells the Scout what to look for. It works
                for any field — healthcare, legal, trades, tech, anything with online postings.
              </p>
              <Field label="Profile name">
                <Input value={search.profileName} onChange={(e) => setSearch({ ...search, profileName: e.target.value })} />
              </Field>
              <Field label="Target titles" hint="Comma-separated. The Scout keeps postings whose titles match these.">
                <Input value={search.titles} onChange={(e) => setSearch({ ...search, titles: e.target.value })} placeholder="e.g. Registered Nurse, Nurse Practitioner" />
              </Field>
              <Field label="Keywords (optional)" hint="Comma-separated. Boosts matches mentioning these.">
                <Input value={search.keywords} onChange={(e) => setSearch({ ...search, keywords: e.target.value })} placeholder="e.g. ICU, telemetry" />
              </Field>
              <div className="grid grid-cols-2 gap-4 items-end">
                <Field label="Comp floor (annual $, optional)">
                  <Input value={search.compMin} onChange={(e) => setSearch({ ...search, compMin: e.target.value })} inputMode="numeric" placeholder="90000" />
                </Field>
                <Switch checked={search.remote} onCheckedChange={(v) => setSearch({ ...search, remote: v })} label="Remote roles only" />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col gap-4 max-w-[620px]">
              <p className="text-[15px] leading-[23px] text-text2">
                The Scout works with <b className="font-semibold text-text">zero keys</b> (RemoteOK + company boards).
                Two free keys widen coverage a lot. Keys are written to your local <Code>.env</Code> — they never
                leave this machine and are never committed.
              </p>
              <div className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-accent" aria-hidden />
                  <span className="text-sm font-semibold text-text">Adzuna (broad coverage, free)</span>
                  {status.envKeys.adzuna && <span className="text-xs font-semibold text-success ml-auto">Configured</span>}
                </div>
                <p className="text-[13px] leading-5 text-text2">
                  Sign up at <a href="https://developer.adzuna.com" target="_blank" rel="noreferrer" className="text-accent font-semibold">developer.adzuna.com</a>{" "}
                  (free), then paste the App ID and App Key it shows you.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Adzuna App ID">
                    <Input value={keys.ADZUNA_APP_ID} onChange={(e) => setKeys({ ...keys, ADZUNA_APP_ID: e.target.value })} autoComplete="off" />
                  </Field>
                  <Field label="Adzuna App Key">
                    <Input value={keys.ADZUNA_APP_KEY} onChange={(e) => setKeys({ ...keys, ADZUNA_APP_KEY: e.target.value })} autoComplete="off" />
                  </Field>
                </div>
              </div>
              <div className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-accent" aria-hidden />
                  <span className="text-sm font-semibold text-text">JSearch via RapidAPI (LinkedIn/Indeed-posted roles, free tier)</span>
                  {status.envKeys.jsearch && <span className="text-xs font-semibold text-success ml-auto">Configured</span>}
                </div>
                <p className="text-[13px] leading-5 text-text2">
                  Get a free key at{" "}
                  <a href="https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch" target="_blank" rel="noreferrer" className="text-accent font-semibold">rapidapi.com — JSearch</a>.
                </p>
                <Field label="RapidAPI key">
                  <Input value={keys.RAPIDAPI_KEY} onChange={(e) => setKeys({ ...keys, RAPIDAPI_KEY: e.target.value })} autoComplete="off" />
                </Field>
              </div>
              <p className="text-xs text-text2">Skip this and add keys later — Settings shows the same setup health.</p>
            </div>
          )}

          {step === 6 && (
            <div className="flex flex-col gap-4 max-w-[620px]">
              <p className="text-[15px] leading-[23px] text-text2">
                Upcoming features (follow-up drafting, interview reminders) read your mail and calendar through{" "}
                <b className="font-semibold text-text">Claude&apos;s own connectors</b> — the app itself never touches
                your accounts. Connecting now is optional; nothing today requires it.
              </p>
              {[
                {
                  icon: Mail,
                  title: "Gmail",
                  body: (
                    <>
                      In Claude Code run <Code>claude</Code> → <Code>/mcp</Code>, or connect at{" "}
                      <a href="https://claude.ai/settings/connectors" target="_blank" rel="noreferrer" className="text-accent font-semibold">claude.ai/settings/connectors</a>.
                      Grant <b className="font-semibold text-text">read-only mail</b> access — JobHQ&apos;s rules never
                      send email; drafts only, and only in later phases.
                    </>
                  ),
                },
                {
                  icon: CalendarDays,
                  title: "Google Calendar",
                  body: (
                    <>
                      Same connectors page — grant calendar read/write so interview events can be added for you (a
                      future phase; you approve each event).
                    </>
                  ),
                },
                {
                  icon: Mail,
                  title: "Outlook & Outlook Calendar",
                  body: (
                    <>
                      Connect Microsoft 365 the same way if your mail lives in Outlook. Grant read-only mail and
                      calendar read/write. If your Claude plan doesn&apos;t show a Microsoft connector yet, skip this —
                      everything else works without it.
                    </>
                  ),
                },
              ].map(({ icon: Icon, title, body }) => (
                <div key={title} className="bg-card border border-border rounded-lg p-[18px] flex items-start gap-3.5">
                  <span className="size-9 rounded-[9px] bg-accent-soft flex items-center justify-center shrink-0" aria-hidden>
                    <Icon className="size-[18px] text-accent" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-text">{title}</div>
                    <div className="text-[13px] leading-5 text-text2 mt-1">{body}</div>
                  </div>
                </div>
              ))}
              <div className="flex items-start gap-2.5 bg-card2 border border-border rounded-[10px] px-4 py-3 text-[13px] leading-5 text-text2">
                <ShieldCheck className="size-4 shrink-0 mt-0.5" aria-hidden />
                <span>
                  Permissions to grant: <b className="font-semibold text-text">mail read-only</b>,{" "}
                  <b className="font-semibold text-text">calendar read/write</b>. JobHQ never auto-sends email and
                  never auto-submits applications.
                </span>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="flex flex-col gap-4 max-w-[620px]">
              <p className="text-[15px] leading-[23px] text-text2">Here&apos;s where everything stands:</p>
              <div className="flex flex-col gap-2.5">
                <CheckRow ok={status.claudeCli} label="Claude Code CLI" fix={<>Install + sign in, then re-run the check from Settings.</>} />
                <CheckRow ok={status.careerProfile} label="Career profile written" fix={<>Go back to &quot;Your background&quot; and save it.</>} />
                <CheckRow ok={!!status.activeProfile} label={`Search profile${status.activeProfile ? `: ${status.activeProfile.name}` : ""}`} fix={<>Go back to &quot;Your first search&quot;.</>} />
                <CheckRow ok={status.searchesConfig} label="Fetcher config (scout/searches.json)" fix={<>Created with your first search — go back a step if missing.</>} />
                <CheckRow ok={status.envKeys.adzuna || status.envKeys.jsearch} label="Job-API keys (optional)" fix={<>Zero-key sources still work; add keys later in onboarding or .env.</>} />
                <CheckRow ok={status.resumeWriterSkill} label="resume-writer skill" fix={<>Installed automatically when you click &quot;Open JobHQ&quot; below.</>} />
                <CheckRow ok={status.libreoffice} label="LibreOffice for PDFs (optional)" fix={<>.docx documents still generate without it.</>} />
              </div>
              {li?.capturedAt && (
                <div className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-2">
                  <span className="text-sm font-semibold text-text">One-time profile validation (recommended)</span>
                  <p className="text-[13px] leading-5 text-text2">
                    Have Claude compare your pasted résumé against the imported LinkedIn snapshot and reconcile any
                    differences, so your career profile is accurate before the first documents are written. Run this
                    once in your terminal:
                  </p>
                  <Code>{'(unset ANTHROPIC_API_KEY; claude -p "$(cat scripts/validate-profile.md)")'}</Code>
                </div>
              )}
              <div className="flex items-start gap-3 bg-accent-soft border border-accent-border rounded-lg px-4 py-3.5">
                <Rocket className="size-[18px] text-accent shrink-0 mt-0.5" aria-hidden />
                <div className="text-[13px] leading-5 text-text2">
                  <b className="font-semibold text-text">Your first run:</b> open <b className="font-semibold text-text">Find Jobs</b>,
                  copy the Scout command into your terminal, and watch scored roles land in your pipeline. Roles under
                  75 are filtered out automatically — you only ever see what&apos;s worth your time.
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            {step > 0 && (
              <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={busy}>
                Back
              </Button>
            )}
            <Button onClick={next} loading={busy}>
              {step === 0 && "Let's set up"}
              {step > 0 && step < STEPS.length - 1 && "Continue"}
              {step === STEPS.length - 1 && "Open JobHQ"}
            </Button>
            {(step === 5 || step === 6) && (
              <Button variant="ghost" onClick={() => setStep((s) => s + 1)} disabled={busy}>
                Skip for now
              </Button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
