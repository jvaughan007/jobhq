#!/usr/bin/env node
// Narrative cover-letter generator (house format): centered name +
// contact line (phone | email | linkedin | github), date, salutation, justified
// paragraphs, sign-off. Deterministic + polished. Uses the `docx` npm
// package (a local dependency of JobHQ).
//
//   node gen-cover.mjs --config <config.json> --out <out.docx>
//
// Config: {
//   name, date, salutation, signOff, signature,
//   contact: { phone, email, linkedin:{label,url}, github:{label,url} },
//   paragraphs: [ "...", "..." ]
// }
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, AlignmentType, UnderlineType } = require("docx");

function arg(name) { const i = process.argv.indexOf(`--${name}`); return i === -1 ? null : process.argv[i + 1]; }
const configPath = arg("config"), outPath = arg("out");
if (!configPath || !outPath) { console.error("Usage: gen-cover.mjs --config <json> --out <docx>"); process.exit(2); }
const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));

const FONT = "Arial";
const link = (l, url) =>
  url ? new ExternalHyperlink({ link: url, children: [new TextRun({ text: l, style: "Hyperlink", size: 20, font: FONT })] })
      : new TextRun({ text: l, size: 20, font: FONT });
const sep = () => new TextRun({ text: "  |  ", size: 20, font: FONT });

const c = cfg.contact || {};
const contactBits = [];
if (c.phone) contactBits.push(new TextRun({ text: c.phone, size: 20, font: FONT }));
if (c.email) contactBits.push(link(c.email, "mailto:" + c.email));
if (c.linkedin) contactBits.push(link(c.linkedin.label, c.linkedin.url));
if (c.github) contactBits.push(link(c.github.label, c.github.url));
const contactLine = [];
contactBits.forEach((b, i) => { if (i) contactLine.push(sep()); contactLine.push(b); });

const children = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 },
    children: [new TextRun({ text: cfg.name, bold: true, size: 32, font: FONT })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: contactLine }),
];
if (cfg.date) children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: cfg.date, size: 22, font: FONT })] }));
children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: cfg.salutation, size: 22, font: FONT })] }));
for (const p of cfg.paragraphs || []) {
  children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 160 }, children: [new TextRun({ text: p, size: 22, font: FONT })] }));
}
children.push(new Paragraph({ spacing: { before: 80, after: 0 }, children: [new TextRun({ text: cfg.signOff || "Best regards,", size: 22, font: FONT })] }));
children.push(new Paragraph({ spacing: { before: 0 }, children: [new TextRun({ text: cfg.signature || cfg.name, bold: true, size: 22, font: FONT })] }));

const doc = new Document({
  creator: cfg.name,
  title: `${cfg.name} - Cover Letter`,
  styles: { default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [{ id: "Hyperlink", name: "Hyperlink", basedOn: "Normal", run: { color: "0563C1", underline: { type: UnderlineType.SINGLE } } }] },
  sections: [{ properties: { page: { margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } }, children }],
});
Packer.toBuffer(doc).then((buf) => { fs.mkdirSync(path.dirname(outPath), { recursive: true }); fs.writeFileSync(outPath, buf); console.log("Wrote " + outPath); });
