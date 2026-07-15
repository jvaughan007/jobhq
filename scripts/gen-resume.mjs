#!/usr/bin/env node
// Deterministic, ATS-friendly résumé .docx generator. Config-driven; no AI.
// Ships with JobHQ so a fresh clone can generate documents with zero external
// skills installed. (If you have your own resume-writer skill, point
// RESUME_WRITER_DIR at it and render-resume.sh will use that instead.)
//
//   node scripts/gen-resume.mjs --config <config.json> --out <out.docx>
//
// Config schema (all sections optional except contact.name):
// {
//   "contact": {
//     "name": "...", "phone": "...", "email": "...",
//     "location": "City, ST",
//     "rightSecondary": {"label":"linkedin.com/in/…","url":"https://…"},
//     "github": {"label":"github.com/…","url":"https://…"}
//   },
//   "headline": {"title":"Senior Frontend Engineer","subtitle":"React · TypeScript · Accessibility"},
//   "summary": "…",
//   "skills": [{"label":"Languages","value":"TypeScript, Python"}, …],
//   "experience": [{"company":"…","location":"…","dates":"2021 – Present",
//                   "title":"…","description":"…","bullets":["…", "**Led** …"]}, …],
//   "education": [{"school":"…","credential":"…","dates":"…"}, …],
//   "certifications": ["…", …]
// }
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  UnderlineType,
} = require("docx");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? null : process.argv[i + 1];
}
const configPath = arg("config");
const outPath = arg("out");
if (!configPath || !outPath) {
  console.error("Usage: gen-resume.mjs --config <json> --out <docx>");
  process.exit(2);
}
const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
if (!cfg.contact?.name) {
  console.error("config.contact.name is required");
  process.exit(2);
}

const FONT = "Arial";
const BODY = 21; // half-points (10.5pt)
const RIGHT_TAB = 10465; // page width minus margins, twips

const run = (text, opts = {}) => new TextRun({ text, font: FONT, size: BODY, ...opts });
const link = (label, url, opts = {}) =>
  url
    ? new ExternalHyperlink({
        link: url,
        children: [new TextRun({ text: label, style: "Hyperlink", font: FONT, size: BODY, ...opts })],
      })
    : run(label, opts);

/** Parse sparse **bold** markers into runs. */
function inlineRuns(text, opts = {}) {
  const parts = String(text).split(/\*\*/);
  return parts.map((p, i) => run(p, { ...opts, bold: i % 2 === 1 || opts.bold }));
}

function sectionHeading(text) {
  return new Paragraph({
    spacing: { before: 220, after: 90 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "444444", space: 2 } },
    children: [new TextRun({ text: text.toUpperCase(), bold: true, font: FONT, size: 22, characterSpacing: 20 })],
  });
}

const children = [];

// ---- Header: name + contact line ----
children.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
    children: [new TextRun({ text: cfg.contact.name, bold: true, font: FONT, size: 34 })],
  })
);
const c = cfg.contact;
const bits = [];
if (c.location) bits.push(run(c.location, { size: 20 }));
if (c.phone) bits.push(run(c.phone, { size: 20 }));
if (c.email) bits.push(link(c.email, `mailto:${c.email}`, { size: 20 }));
if (c.rightSecondary?.label) bits.push(link(c.rightSecondary.label, c.rightSecondary.url, { size: 20 }));
if (c.github?.label) bits.push(link(c.github.label, c.github.url, { size: 20 }));
const contactLine = [];
bits.forEach((b, i) => {
  if (i) contactLine.push(new TextRun({ text: "  |  ", font: FONT, size: 20 }));
  contactLine.push(b);
});
children.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: "222222", space: 6 } },
    children: contactLine,
  })
);

// ---- Headline ----
if (cfg.headline?.title) {
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: cfg.headline.subtitle ? 20 : 120 },
      children: [new TextRun({ text: cfg.headline.title, bold: true, font: FONT, size: 26 })],
    })
  );
  if (cfg.headline.subtitle) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [new TextRun({ text: cfg.headline.subtitle, italics: true, font: FONT, size: 21, color: "444444" })],
      })
    );
  }
}

// ---- Summary ----
if (cfg.summary) {
  children.push(sectionHeading("Summary"));
  children.push(
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 80 }, children: inlineRuns(cfg.summary) })
  );
}

// ---- Skills ----
if (cfg.skills?.length) {
  children.push(sectionHeading("Skills"));
  for (const s of cfg.skills) {
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [run(`${s.label}:  `, { bold: true }), ...inlineRuns(s.value ?? "")],
      })
    );
  }
}

// ---- Experience ----
if (cfg.experience?.length) {
  children.push(sectionHeading("Experience"));
  for (const e of cfg.experience) {
    children.push(
      new Paragraph({
        spacing: { before: 110, after: 20 },
        tabStops: [{ type: TabStopType.RIGHT, position: RIGHT_TAB }],
        children: [
          new TextRun({ text: e.title ?? "", bold: true, font: FONT, size: 22 }),
          new TextRun({ text: `\t${e.dates ?? ""}`, font: FONT, size: 20, color: "444444" }),
        ],
      })
    );
    children.push(
      new Paragraph({
        spacing: { after: e.description || e.bullets?.length ? 40 : 80 },
        children: [
          run(e.company ?? "", { italics: true }),
          ...(e.location ? [run(`  ·  ${e.location}`, { italics: true, color: "444444", size: 20 })] : []),
        ],
      })
    );
    if (e.description) {
      children.push(
        new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 40 }, children: inlineRuns(e.description) })
      );
    }
    for (const b of e.bullets ?? []) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 30 },
          children: inlineRuns(b),
        })
      );
    }
  }
}

// ---- Education ----
if (cfg.education?.length) {
  children.push(sectionHeading("Education"));
  for (const ed of cfg.education) {
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        tabStops: [{ type: TabStopType.RIGHT, position: RIGHT_TAB }],
        children: [
          run(ed.credential ?? "", { bold: true }),
          run(ed.school ? `  —  ${ed.school}` : ""),
          new TextRun({ text: `\t${ed.dates ?? ""}`, font: FONT, size: 20, color: "444444" }),
        ],
      })
    );
  }
}

// ---- Certifications ----
if (cfg.certifications?.length) {
  children.push(sectionHeading("Certifications"));
  for (const cert of cfg.certifications) {
    children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 30 }, children: inlineRuns(cert) }));
  }
}

const doc = new Document({
  creator: cfg.contact.name,
  title: `${cfg.contact.name} - Resume`,
  styles: {
    default: { document: { run: { font: FONT, size: BODY } } },
    paragraphStyles: [
      {
        id: "Hyperlink",
        name: "Hyperlink",
        basedOn: "Normal",
        run: { color: "0563C1", underline: { type: UnderlineType.SINGLE } },
      },
    ],
  },
  sections: [
    {
      properties: { page: { margin: { top: 800, right: 900, bottom: 800, left: 900 } } },
      children,
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  console.log("Wrote " + outPath);
});
