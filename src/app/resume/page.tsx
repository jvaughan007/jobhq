import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Mail, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { documents, jobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { fileUrl, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Documents" };

// Every tailored résumé and cover letter the Worker has generated, newest
// first, grouped by job — one library for everything you might re-send.
export default function DocumentsPage() {
  const rows = db
    .select({
      id: documents.id,
      jobId: documents.jobId,
      kind: documents.kind,
      path: documents.path,
      createdAt: documents.createdAt,
      company: jobs.company,
      role: jobs.role,
    })
    .from(documents)
    .innerJoin(jobs, eq(documents.jobId, jobs.id))
    .all()
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

  const byJob = new Map<string, { company: string; role: string; createdAt: string; docs: typeof rows }>();
  for (const r of rows) {
    const entry = byJob.get(r.jobId) ?? { company: r.company, role: r.role, createdAt: r.createdAt, docs: [] };
    entry.docs.push(r);
    byJob.set(r.jobId, entry);
  }

  return (
    <AppShell active="resume" title="Documents">
      <div className="max-w-[860px] mx-auto flex flex-col gap-5">
        <div className="text-sm text-text2">
          Every tailored résumé and cover letter Claude has written for you, newest first. Generate new ones from a
          job&apos;s detail page.
        </div>

        {byJob.size === 0 ? (
          <EmptyState
            icon={<FileText />}
            title="No documents yet"
            description="Open a qualified job and click Generate documents — Claude writes a tailored résumé and cover letter for that role."
            action={
              <Link href="/jobs">
                <Button>
                  <Search className="size-4" aria-hidden />
                  Go to your jobs
                </Button>
              </Link>
            }
          />
        ) : (
          [...byJob.entries()].map(([jobId, group]) => (
            <section key={jobId} className="bg-card border border-border rounded-lg overflow-hidden">
              <div className="flex items-center justify-between gap-4 px-[18px] py-3.5 border-b border-border">
                <h2 className="text-[15px] font-semibold text-text truncate">
                  {group.company} — {group.role}
                </h2>
                <Link href={`/jobs/${jobId}`} className="text-[13px] font-semibold text-accent whitespace-nowrap rounded-sm">
                  Open job →
                </Link>
              </div>
              <div className="flex flex-col">
                {group.docs.map((d, i) => (
                  <div
                    key={d.id}
                    className={`flex items-center gap-3.5 px-[18px] py-3 ${i < group.docs.length - 1 ? "border-b border-border" : ""}`}
                  >
                    <span className="size-8 rounded-[8px] bg-accent-soft flex items-center justify-center shrink-0" aria-hidden>
                      {d.kind === "cover" ? (
                        <Mail className="size-4 text-accent" />
                      ) : (
                        <FileText className="size-4 text-accent" />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-text">
                        {d.kind === "cover" ? "Cover letter" : d.kind === "resume" ? "Resume" : "Answers"}
                      </div>
                      <div className="text-xs text-text2">{formatDate(d.createdAt)}</div>
                    </div>
                    <a
                      href={fileUrl(d.path)}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center text-xs font-semibold rounded-[7px] px-3 py-2 ${
                        d.path.endsWith(".pdf")
                          ? "text-accent-fg bg-accent hover:brightness-110"
                          : "text-text bg-card border border-border hover:bg-card2"
                      }`}
                      aria-label={`Open ${d.kind} (${d.path.endsWith(".pdf") ? "PDF" : "DOCX"}) for ${group.company}`}
                    >
                      {d.path.endsWith(".pdf") ? "PDF" : "DOCX"}
                    </a>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </AppShell>
  );
}
