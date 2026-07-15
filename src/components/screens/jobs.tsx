"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/controls";
import { ScoreChip, StagePill, Tag, VerifyBadge, pillStage } from "@/components/ui/badge";
import { EmptyState, Tooltip } from "@/components/ui/feedback";
import { Table, TableHead, TableHeadCell, SortableHeadCell, TableRow, TableCell } from "@/components/ui/table";
import { AddJobDialog } from "@/components/AddJobDialog";

export interface JobRow {
  id: string;
  company: string;
  role: string;
  score: number | null;
  stage: string;
  source: string | null;
  /** True when the full job description was captured (short snippets need verifying). */
  hasFullJd: boolean;
  followUpAt: string | null;
}

const SEGMENTS = ["All", "Qualified", "Applied", "Interviewing", "Other"] as const;
type Segment = (typeof SEGMENTS)[number];

function inSegment(stage: string, seg: Segment): boolean {
  if (seg === "All") return true;
  if (seg === "Qualified") return stage === "qualified";
  if (seg === "Applied") return stage === "applied";
  if (seg === "Interviewing") return stage === "interview" || stage === "offer";
  return stage === "skip" || stage === "sourced" || stage === "rejected" || stage === "closed";
}

export function JobsScreen({
  jobs,
  profileName,
  allProfiles,
}: {
  jobs: JobRow[];
  profileName: string;
  allProfiles: boolean;
}) {
  const router = useRouter();
  const [seg, setSeg] = useState<Segment>("All");
  const [q, setQ] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = jobs.filter(
      (j) => inSegment(j.stage, seg) && (!needle || `${j.company} ${j.role}`.toLowerCase().includes(needle))
    );
    return rows.sort((a, b) =>
      sortDir === "desc" ? (b.score ?? -1) - (a.score ?? -1) : (a.score ?? -1) - (b.score ?? -1)
    );
  }, [jobs, seg, q, sortDir]);

  return (
    <AppShell
      active="jobs"
      title="Jobs"
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-[15px]" aria-hidden />
            Add a job
          </Button>
          <Button size="sm" onClick={() => router.push("/find")}>
            <Search className="size-[15px]" aria-hidden />
            Find new jobs
          </Button>
        </>
      }
    >
      <div className="max-w-[1100px] mx-auto flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Segmented options={SEGMENTS} value={seg} onChange={setSeg} label="Filter by stage" />
            <span className="text-[13px] text-text2" aria-live="polite">
              {filtered.length} {allProfiles ? "across all profiles" : `in ${profileName}`}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="size-4 text-text2 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search company or role"
                aria-label="Search company or role"
                className="pl-8 w-64"
              />
            </div>
            <Link
              href={allProfiles ? "/jobs" : "/jobs?all=1"}
              className="text-[13px] font-semibold text-text2 border border-border rounded px-3 py-2 hover:border-accent hover:text-accent whitespace-nowrap"
            >
              {allProfiles ? "Active profile only" : "All profiles"}
            </Link>
          </div>
        </div>

        {jobs.length === 0 ? (
          <EmptyState
            icon={<Search />}
            title="No jobs yet"
            description="Let Claude search job boards and score roles against this profile."
            action={
              <Button onClick={() => router.push("/find")}>
                <Search className="size-4" aria-hidden />
                Find your first jobs
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <div className="bg-card border border-border rounded-lg px-6 py-12 text-center text-sm text-text2">
            No jobs match these filters.{" "}
            <button onClick={() => { setSeg("All"); setQ(""); }} className="text-accent font-semibold cursor-pointer">
              Clear
            </button>
          </div>
        ) : (
          <Table template="1.3fr 1.7fr 110px 130px 90px">
            <TableHead>
              <TableHeadCell>Company</TableHeadCell>
              <TableHeadCell>Role</TableHeadCell>
              <SortableHeadCell
                direction={sortDir}
                onToggle={() => setSortDir((d) => (d === "desc" ? "asc" : "desc"))}
              >
                Score
              </SortableHeadCell>
              <TableHeadCell>Stage</TableHeadCell>
              <TableHeadCell>Source</TableHeadCell>
            </TableHead>
            {filtered.map((j, i) => (
              <TableRow key={j.id} last={i === filtered.length - 1} href={`/jobs/${j.id}`}>
                <TableCell primary>{j.company}</TableCell>
                <span className="flex items-center gap-2 text-sm text-text2 min-w-0">
                  <span className="truncate">{j.role}</span>
                  {!j.hasFullJd && (
                    <Tooltip label="Short description captured — verify details on the original posting">
                      <VerifyBadge label="Verify" />
                    </Tooltip>
                  )}
                </span>
                {j.score != null ? <ScoreChip score={j.score} compact /> : <span className="text-text2 text-sm">—</span>}
                <StagePill stage={pillStage(j.stage)} />
                <span className="text-[13px] text-text2 truncate">{j.source ? <Tag>{j.source}</Tag> : "—"}</span>
              </TableRow>
            ))}
          </Table>
        )}
      </div>
      <AddJobDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </AppShell>
  );
}
