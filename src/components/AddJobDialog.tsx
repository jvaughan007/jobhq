"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

const inputClass =
  "text-sm font-medium text-text bg-card border border-border rounded px-3 py-[9px] w-full focus:outline-none focus:border-accent focus:ring-[3px] focus:ring-[var(--ring)] placeholder:text-text3";

/** Manually add a role the user found themselves. It lands in Qualified. */
export function AddJobDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const titleId = useId();
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setCompany("");
    setRole("");
    setUrl("");
    setError(null);
    onClose();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!company.trim() || !role.trim()) {
      setError("Company and role are both required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ company, role, url: url.trim() || undefined }),
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { action: "created" | "repost"; id: string };
      toast({
        tone: "success",
        title: data.action === "created" ? "Job added to Qualified" : "Already in your pipeline",
        description: `${company.trim()} — ${role.trim()}`,
      });
      close();
      router.push(`/jobs/${data.id}`);
      router.refresh();
    } catch {
      setError("Couldn't add the job. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={close} labelledBy={titleId} dismissOnBackdrop={false}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-[17px] font-semibold text-text">Add a job</h2>
          <p className="text-[13px] leading-5 text-text2">
            Found a role yourself? Add it here — it goes straight to Qualified.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="add-company" className="text-[13px] font-semibold text-text">Company</label>
          <input id="add-company" data-autofocus value={company} onChange={(e) => setCompany(e.target.value)} className={inputClass} placeholder="Acme Inc." />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="add-role" className="text-[13px] font-semibold text-text">Role</label>
          <input id="add-role" value={role} onChange={(e) => setRole(e.target.value)} className={inputClass} placeholder="Senior Frontend Engineer" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="add-url" className="text-[13px] font-semibold text-text">
            Posting URL <span className="font-normal text-text2">(optional)</span>
          </label>
          <input id="add-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} placeholder="https://…" />
        </div>
        {error && (
          <div role="alert" className="text-[13px] font-medium text-danger">{error}</div>
        )}
        <div className="flex justify-end gap-2.5 mt-1">
          <Button type="button" variant="secondary" size="sm" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={busy}>
            Add job
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
