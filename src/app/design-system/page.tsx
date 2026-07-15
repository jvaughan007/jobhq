"use client";

import { useState } from "react";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  FileText,
  Home,
  List,
  MoreVertical,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, StatCard } from "@/components/ui/card";
import { CountBadge, ScoreChip, StagePill, Tag, VerifyBadge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Checkbox, Radio, Segmented, Switch } from "@/components/ui/controls";
import { WizardStepper } from "@/components/ui/stepper";
import { ConnectionPill, IndeterminateBar, LinearProgress, Spinner, WorkingPanel } from "@/components/ui/working";
import { Banner, ConfirmDialog, EmptyState, Skeleton, Toast, Tooltip } from "@/components/ui/feedback";
import { Sidebar, SidebarItem, TopBar, Breadcrumb } from "@/components/ui/nav";
import { Table, TableCell, TableHead, TableHeadCell, TableRow } from "@/components/ui/table";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="text-xs font-semibold uppercase tracking-[0.1em] text-text3">{title}</div>
      {children}
    </section>
  );
}

function Kit() {
  const [theme, setTheme] = useState<"Light" | "Dark" | "System">("Light");
  const [notif, setNotif] = useState(true);
  const [remote, setRemote] = useState(true);
  const [employment, setEmployment] = useState<"ft" | "contract">("ft");
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="bg-bg text-text p-8 flex flex-col gap-11 font-sans">
      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <Search className="size-4" />
            Primary
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button disabled>Disabled</Button>
          <Button loading>Working…</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm">
            Small
          </Button>
          <Button variant="secondary" size="md">
            Medium
          </Button>
          <Button variant="secondary" size="lg">
            Large
          </Button>
        </div>
      </Section>

      <Section title="Inputs & controls">
        <div className="grid grid-cols-2 gap-5">
          <Field label="Target role" hint="We score new roles against this.">
            <Input defaultValue="Senior Product Designer" />
          </Field>
          <Field label="Comp floor" hint="Enter a whole number, e.g. 120000." error>
            <Input defaultValue="80,00" error />
          </Field>
          <Field label="Notes" className="col-span-2">
            <Textarea defaultValue="Reached out to the hiring manager on LinkedIn." />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-7">
          <Switch checked={notif} onCheckedChange={setNotif} label="OS notifications" />
          <Checkbox checked={remote} onCheckedChange={setRemote} label="Remote only" />
          <Radio checked={employment === "ft"} onSelect={() => setEmployment("ft")} label="Full-time" />
          <Radio checked={employment === "contract"} onSelect={() => setEmployment("contract")} label="Contract" />
        </div>
        <Segmented options={["Light", "Dark", "System"] as const} value={theme} onChange={setTheme} />
      </Section>

      <Section title="Cards">
        <div className="grid grid-cols-3 gap-4">
          <Card className="flex flex-col gap-2">
            <div className="text-[15px] font-semibold text-text">Standard card</div>
            <div className="text-[13px] leading-5 text-text2">Flat surface with a hairline border.</div>
          </Card>
          <Card interactive className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold text-text">Interactive</div>
              <ArrowRight className="size-4 text-text3" />
            </div>
            <div className="text-[13px] leading-5 text-text2">Hover to lift. Whole card is the click target.</div>
          </Card>
          <StatCard icon={<Briefcase />} label="Qualified" value="12" delta="+5 this week" />
        </div>
      </Section>

      <Section title="Badges, score chips & status">
        <div className="flex flex-wrap gap-2.5">
          <ScoreChip score={92} />
          <ScoreChip score={78} />
          <ScoreChip score={61} />
          <ScoreChip score={34} />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <StagePill stage="qualified" />
          <StagePill stage="applied" />
          <StagePill stage="interviewing" />
          <StagePill stage="skip" />
          <StagePill stage="archived" />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Tag>RemoteOK</Tag>
          <Tag>LinkedIn</Tag>
          <VerifyBadge />
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-text">
            Review qualified
            <CountBadge count={6} />
          </span>
        </div>
      </Section>

      <Section title="Table / list">
        <Table template="1.4fr 1.6fr 96px 110px 40px">
          <TableHead>
            <TableHeadCell>Company</TableHeadCell>
            <TableHeadCell>Role</TableHeadCell>
            <TableHeadCell sorted>
              Score
              <ChevronDown className="size-3" />
            </TableHeadCell>
            <TableHeadCell>Stage</TableHeadCell>
            <TableHeadCell />
          </TableHead>
          <TableRow>
            <TableCell primary>Acme</TableCell>
            <TableCell>Senior Product Designer</TableCell>
            <ScoreChip score={92} compact />
            <StagePill stage="qualified" />
            <span className="flex justify-center">
              <MoreVertical className="size-4 text-text3 cursor-pointer" />
            </span>
          </TableRow>
          <TableRow selected>
            <TableCell primary>Northwind</TableCell>
            <TableCell>Staff UX Designer</TableCell>
            <ScoreChip score={78} compact />
            <StagePill stage="applied" />
            <span className="flex justify-center">
              <MoreVertical className="size-4 text-text3 cursor-pointer" />
            </span>
          </TableRow>
          <TableRow last>
            <TableCell primary>Globex</TableCell>
            <span className="flex items-center gap-2 text-sm text-text2">
              Product Designer
              <VerifyBadge label="Verify" />
            </span>
            <ScoreChip score={61} compact />
            <StagePill stage="skip" />
            <span className="flex justify-center">
              <MoreVertical className="size-4 text-text3 cursor-pointer" />
            </span>
          </TableRow>
        </Table>
      </Section>

      <Section title="Navigation">
        <div className="grid grid-cols-[240px_1fr] gap-4 items-start">
          <Sidebar>
            <SidebarItem icon={<Home />} label="Today" active />
            <SidebarItem icon={<List />} label="Jobs" />
            <SidebarItem icon={<Search />} label="Find Jobs" />
            <SidebarItem icon={<FileText />} label="Resume" />
            <SidebarItem icon={<Settings />} label="Settings" />
          </Sidebar>
          <div className="flex flex-col gap-4">
            <TopBar
              title="Jobs"
              actions={
                <>
                  <Button variant="secondary" size="sm">
                    <Plus className="size-[15px]" />
                    Add a job
                  </Button>
                  <Button size="sm">
                    <Search className="size-[15px]" />
                    Find new jobs
                  </Button>
                </>
              }
            />
            <Breadcrumb items={["Jobs", "Acme — Senior Product Designer"]} />
          </div>
        </div>
      </Section>

      <Section title="Wizard stepper">
        <WizardStepper
          steps={["Welcome", "Connect Claude", "Choose your workspace", "Your basics", "You're ready"]}
          current={2}
        />
      </Section>

      <Section title='"Claude is working" & progress'>
        <WorkingPanel
          title="Scoring 38 roles against your profile…"
          percent={62}
          stepLabel="Step 3 of 5"
          onStop={() => {}}
          activity={[
            { time: "10:32:04", text: "Searched RemoteOK — 21 roles found" },
            { time: "10:32:11", text: "Searched LinkedIn — 17 roles found" },
            { time: "10:32:19", text: "Scoring against your profile…", active: true },
          ]}
        />
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex flex-col gap-1.5 w-50">
            <span className="text-xs font-medium text-text3">Determinate</span>
            <LinearProgress value={45} />
          </div>
          <div className="flex flex-col gap-1.5 w-50">
            <span className="text-xs font-medium text-text3">Indeterminate</span>
            <IndeterminateBar />
          </div>
          <div className="flex items-center gap-2">
            <Spinner />
            <span className="text-[13px] font-medium text-text2">Spinner</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <ConnectionPill status="connected" />
          <ConnectionPill status="working" />
          <ConnectionPill status="attention" />
        </div>
      </Section>

      <Section title="Feedback">
        <div className="flex flex-col gap-2.5 max-w-105">
          <Toast
            tone="success"
            title="Claude finished preparing 4 applications"
            description="Open Jobs to review them."
            onDismiss={() => {}}
          />
          <Toast
            tone="danger"
            title="Couldn't read the job description"
            description="The original posting may have moved."
            actionLabel="Try again"
          />
        </div>
        <Banner tone="warning" actionLabel="Reconnect">
          Claude isn&apos;t connected yet — AI actions are paused until you reconnect.
        </Banner>
        <div className="flex flex-wrap gap-6 items-start">
          <Tooltip label="Connect Claude to enable this">
            <Button variant="secondary" size="sm">
              Hover me
            </Button>
          </Tooltip>
          <div className="flex flex-col gap-2.5 flex-1 min-w-65">
            <Card className="flex flex-col gap-3">
              <Skeleton className="h-3.5 w-[55%]" />
              <Skeleton className="h-3 w-[85%]" />
              <Skeleton className="h-3 w-[70%]" />
            </Card>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 items-start">
          <div className="flex flex-col gap-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirm(true)} className="w-fit">
              Open confirm dialog
            </Button>
          </div>
          <EmptyState
            icon={<Briefcase />}
            title="No jobs yet"
            description="Let Claude search job boards and score roles against your profile."
            action={
              <Button>
                <Search className="size-4" />
                Find your first jobs
              </Button>
            }
          />
        </div>
        <ConfirmDialog
          open={confirm}
          title="Archive this job?"
          description="It moves to Archived and stops appearing in your pipeline. You can restore it anytime — nothing is deleted."
          confirmLabel="Archive"
          onConfirm={() => setConfirm(false)}
          onCancel={() => setConfirm(false)}
        />
      </Section>
    </div>
  );
}

export default function DesignSystemPage() {
  // Contributor tool only — the component gallery does not ship in production.
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="min-h-screen bg-[#E4E4E7] p-7">
      <div className="max-w-[1320px] mx-auto mb-6 flex flex-col gap-1.5">
        <div className="text-[26px] font-semibold text-[#18181B]">JobHQ — Design System</div>
        <div className="text-sm text-[#52525B] max-w-[760px]">
          The implemented component kit (spec §3.4), rendered from one token set in light and dark.
        </div>
      </div>
      <div className="max-w-[1320px] mx-auto grid grid-cols-2 gap-5 items-start">
        <div className="rounded-xl overflow-hidden shadow">
          <div className="bg-white border-b border-[#E7E7E9] px-[18px] py-[11px] flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-[#FBBF24]" />
            <span className="text-[13px] font-semibold text-[#18181B]">Light</span>
          </div>
          <Kit />
        </div>
        <div className="dark rounded-xl overflow-hidden shadow-lg">
          <div className="bg-[#16161A] border-b border-[#26262C] px-[18px] py-[11px] flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-[#6366F1]" />
            <span className="text-[13px] font-semibold text-[#F4F4F5]">Dark</span>
          </div>
          <Kit />
        </div>
      </div>
    </div>
  );
}
