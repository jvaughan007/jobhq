"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, FolderSearch, Pencil, Plus, Archive as ArchiveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { ConfirmDialog, Dialog, EmptyState } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface Criteria {
  queries?: string[];
  roleIncludes?: string[];
  compMin?: number;
  remote?: boolean;
}
export interface ProfileRow {
  id: string;
  name: string;
  careerDirection: string | null;
  baseResumePath: string | null;
  skills: string | null;
  criteria: Criteria;
  isActive: boolean;
  jobCount: number;
}

const emptyForm = { name: "", careerDirection: "", roleIncludes: "", queries: "", compMin: "", remote: true, baseResumePath: "" };

/** Profiles: each is a targeted search identity — résumé, criteria, pipeline. */
export function ProfilesScreen({ profiles, openNew = false }: { profiles: ProfileRow[]; openNew?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const formTitleId = useId();
  const [editing, setEditing] = useState<ProfileRow | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [showForm, setShowForm] = useState(openNew);
  const [confirmArchive, setConfirmArchive] = useState<ProfileRow | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  }
  function openEdit(p: ProfileRow) {
    setEditing(p);
    setForm({
      name: p.name,
      careerDirection: p.careerDirection ?? "",
      roleIncludes: (p.criteria.roleIncludes ?? []).join(", "),
      queries: (p.criteria.queries ?? []).join(", "),
      compMin: p.criteria.compMin ? String(p.criteria.compMin) : "",
      remote: p.criteria.remote ?? true,
      baseResumePath: p.baseResumePath ?? "",
    });
    setShowForm(true);
  }

  async function save() {
    if (!form.name.trim() || busy) return;
    setBusy(true);
    const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
    const payload = {
      name: form.name.trim(),
      careerDirection: form.careerDirection.trim() || undefined,
      baseResumePath: form.baseResumePath.trim() || undefined,
      criteria: {
        roleIncludes: list(form.roleIncludes),
        queries: list(form.queries),
        compMin: form.compMin ? Number(form.compMin) : undefined,
        remote: form.remote,
      },
    };
    try {
      const res = await fetch(editing ? `/api/profiles/${editing.id}` : "/api/profiles", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      toast({ tone: "success", title: editing ? "Profile saved" : "Profile created", description: form.name.trim() });
      setShowForm(false);
      router.refresh();
    } catch {
      toast({ tone: "danger", title: "Couldn't save the profile", description: "Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function patch(id: string, body: object, successTitle: string): Promise<boolean> {
    setBusy(true);
    try {
      const res = await fetch(`/api/profiles/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      toast({ tone: "success", title: successTitle });
      router.refresh();
      return true;
    } catch {
      toast({ tone: "danger", title: "That didn't save", description: "Please try again." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-[960px] mx-auto flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm text-text2">
          Each profile is a targeted search — its own résumé, criteria, and pipeline. Switch between them anytime.
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="size-4" aria-hidden />
          New profile
        </Button>
      </div>

      {profiles.length === 0 ? (
        <EmptyState
          icon={<FolderSearch />}
          title="No profiles yet"
          description="Create your first targeted search — a résumé, skills, and criteria for one career direction."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              New profile
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profiles.map((p) => (
            <div
              key={p.id}
              className={cn(
                "bg-card border rounded-lg p-5 flex flex-col gap-3",
                p.isActive ? "border-accent-border" : "border-border"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="size-9 rounded-[9px] bg-accent-soft flex items-center justify-center shrink-0" aria-hidden>
                    <FolderSearch className="size-[18px] text-accent" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-text truncate">{p.name}</h2>
                    <div className="text-xs text-text2">{p.jobCount} jobs</div>
                  </div>
                </div>
                {p.isActive ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent bg-accent-soft border border-accent-border rounded-full px-2.5 py-0.5">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                    Active
                  </span>
                ) : (
                  <button
                    onClick={() => patch(p.id, { action: "activate" }, `${p.name} is now active`)}
                    className="text-xs font-semibold text-text2 border border-border rounded-full px-2.5 py-1 cursor-pointer hover:border-accent hover:text-accent"
                  >
                    Set active
                  </button>
                )}
              </div>
              {p.careerDirection && <div className="text-[13px] leading-5 text-text2">{p.careerDirection}</div>}
              <div className="flex flex-wrap gap-1.5">
                {(p.criteria.roleIncludes ?? []).slice(0, 4).map((t) => (
                  <span key={t} className="text-xs font-medium text-text2 bg-card2 border border-border rounded-sm px-2 py-0.5">
                    {t}
                  </span>
                ))}
                {p.criteria.compMin ? (
                  <span className="text-xs font-medium text-text2 bg-card2 border border-border rounded-sm px-2 py-0.5">
                    ${Math.round(p.criteria.compMin / 1000)}k floor
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-2 mt-auto pt-1">
                <Button variant="secondary" size="sm" onClick={() => openEdit(p)}>
                  <Pencil className="size-3.5" aria-hidden />
                  Edit
                </Button>
                <Button variant="secondary" size="sm" onClick={() => patch(p.id, { action: "duplicate" }, `Duplicated ${p.name}`)}>
                  <Copy className="size-3.5" aria-hidden />
                  Duplicate
                </Button>
                {!p.isActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmArchive(p)}
                    className="text-text2 hover:text-danger-solid ml-auto"
                    aria-label={`Archive profile ${p.name}`}
                  >
                    <ArchiveIcon className="size-3.5" aria-hidden />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={showForm}
        onClose={() => setShowForm(false)}
        labelledBy={formTitleId}
        dismissOnBackdrop={false}
        className="max-w-[560px] max-h-[88vh] overflow-auto gap-4 p-6"
      >
        <h2 id={formTitleId} className="text-lg font-semibold text-text">
          {editing ? "Edit profile" : "New profile"}
        </h2>

        <Field label="Profile name">
          <Input data-autofocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Frontend, Legal, Product" />
        </Field>
        <Field label="Career direction" hint="One line on what this search is for.">
          <Input
            value={form.careerDirection}
            onChange={(e) => setForm({ ...form, careerDirection: e.target.value })}
            placeholder="Senior frontend roles at product companies"
          />
        </Field>
        <Field label="Target titles" hint="Comma-separated — what the Scout searches for.">
          <Input
            value={form.roleIncludes}
            onChange={(e) => setForm({ ...form, roleIncludes: e.target.value })}
            placeholder="Frontend Engineer, Full-Stack Engineer"
          />
        </Field>
        <Field label="Keywords" hint="Comma-separated — boost matches containing these.">
          <Input
            value={form.queries}
            onChange={(e) => setForm({ ...form, queries: e.target.value })}
            placeholder="react, typescript, accessibility"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4 items-end">
          <Field label="Comp floor (annual $)">
            <Input value={form.compMin} onChange={(e) => setForm({ ...form, compMin: e.target.value })} placeholder="90000" inputMode="numeric" />
          </Field>
          <Switch checked={form.remote} onCheckedChange={(v) => setForm({ ...form, remote: v })} label="Remote only" />
        </div>
        <Field label="Base résumé file (path)" hint="Optional — the résumé this profile tailors from, relative to the JobHQ folder.">
          <Input
            value={form.baseResumePath}
            onChange={(e) => setForm({ ...form, baseResumePath: e.target.value })}
            placeholder="applications/base/resume.docx"
          />
        </Field>

        <div className="flex justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={() => setShowForm(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy} disabled={!form.name.trim()}>
            <Check className="size-4" aria-hidden />
            {editing ? "Save changes" : "Create profile"}
          </Button>
        </div>
      </Dialog>

      <ConfirmDialog
        open={!!confirmArchive}
        title={`Archive ${confirmArchive?.name}?`}
        description="Its jobs are kept and it disappears from the switcher. Nothing is deleted."
        confirmLabel="Archive profile"
        busy={busy}
        onCancel={() => setConfirmArchive(null)}
        onConfirm={async () => {
          if (!confirmArchive) return;
          const ok = await patch(confirmArchive.id, { action: "archive" }, `Archived ${confirmArchive.name}`);
          if (ok) setConfirmArchive(null);
        }}
      />
    </div>
  );
}
