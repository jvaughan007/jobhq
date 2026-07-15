import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { jobs } from "@/lib/db/schema";
import {
  createProfile,
  getActiveProfile,
  setActiveProfile,
  listProfiles,
  updateProfile,
  archiveProfile,
  duplicateProfile,
  parseCriteria,
  profileJobCount,
  ensureDefaultProfile,
} from "@/lib/profiles";

describe("profiles", () => {
  it("creates a profile with serialized criteria and can read it back", () => {
    const db = makeTestDb();
    const p = createProfile(db, {
      name: "Legal",
      careerDirection: "Return to legal roles",
      criteria: { queries: ["paralegal", "legal counsel"], compMin: 90000, remote: true },
    });
    expect(p.id).toMatch(/^PRF-\d{3}$/);
    expect(parseCriteria(p)).toEqual({ queries: ["paralegal", "legal counsel"], compMin: 90000, remote: true });
  });

  it("keeps exactly one active profile when switching", () => {
    const db = makeTestDb();
    const a = createProfile(db, { name: "A" }, true);
    const b = createProfile(db, { name: "B" });
    expect(getActiveProfile(db)!.id).toBe(a.id);
    setActiveProfile(db, b.id);
    expect(getActiveProfile(db)!.id).toBe(b.id);
    expect(listProfiles(db).filter((p) => p.isActive)).toHaveLength(1);
  });

  it("updates fields and re-serializes criteria", () => {
    const db = makeTestDb();
    const p = createProfile(db, { name: "X", criteria: { queries: ["a"] } });
    updateProfile(db, p.id, { name: "X2", criteria: { queries: ["b", "c"] } });
    const updated = listProfiles(db)[0];
    expect(updated.name).toBe("X2");
    expect(parseCriteria(updated).queries).toEqual(["b", "c"]);
  });

  it("archives and re-points active to another profile", () => {
    const db = makeTestDb();
    const a = createProfile(db, { name: "A" }, true);
    const b = createProfile(db, { name: "B" });
    archiveProfile(db, a.id);
    expect(listProfiles(db).map((p) => p.id)).toEqual([b.id]);
    expect(getActiveProfile(db)!.id).toBe(b.id);
  });

  it("duplicates a profile's résumé + criteria under a new name (inactive)", () => {
    const db = makeTestDb();
    const a = createProfile(db, { name: "A", baseResumePath: "r.pdf", criteria: { queries: ["x"] } }, true);
    const copy = duplicateProfile(db, a.id, "A copy");
    expect(copy.name).toBe("A copy");
    expect(copy.baseResumePath).toBe("r.pdf");
    expect(parseCriteria(copy).queries).toEqual(["x"]);
    expect(copy.isActive).toBe(0);
  });

  it("counts non-archived jobs per profile", () => {
    const db = makeTestDb();
    const a = createProfile(db, { name: "A" }, true);
    db.insert(jobs).values({ id: "JOB-001", company: "Acme", role: "Eng", profileId: a.id }).run();
    db.insert(jobs).values({ id: "JOB-002", company: "Beta", role: "Eng", profileId: a.id, archived: 1 }).run();
    expect(profileJobCount(db, a.id)).toBe(1);
  });

  it("ensureDefaultProfile seeds a default and backfills null profile_id jobs", () => {
    const db = makeTestDb();
    db.insert(jobs).values({ id: "JOB-001", company: "Acme", role: "Eng" }).run(); // no profile
    const active = ensureDefaultProfile(db);
    expect(active.name).toBe("My Search");
    const job = db.select().from(jobs).all()[0];
    expect(job.profileId).toBe(active.id);
    // idempotent
    expect(ensureDefaultProfile(db).id).toBe(active.id);
  });
});
