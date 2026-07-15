#!/usr/bin/env node
// Generate a tailored resume .docx from a JSON config (JobHQ house template).
// Usage: node generate-resume.js --config <path> --out <path>

const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, BorderStyle, WidthType, TabStopType,
  ExternalHyperlink, LevelFormat, UnderlineType,
} = require('docx');

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--config') out.config = argv[++i];
    else if (a === '--out') out.out = argv[++i];
  }
  if (!out.config || !out.out) {
    console.error('Usage: generate-resume.js --config <json> --out <docx>');
    process.exit(2);
  }
  return out;
}

function parseInline(text, baseOpts) {
  baseOpts = baseOpts || {};
  const runs = [];
  const re = /\*\*(.+?)\*\*/g;
  let lastIdx = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > lastIdx) {
      runs.push(new TextRun(Object.assign({}, baseOpts, { text: text.slice(lastIdx, m.index) })));
    }
    runs.push(new TextRun(Object.assign({}, baseOpts, { text: m[1], bold: true })));
    lastIdx = re.lastIndex;
  }
  if (lastIdx < text.length) {
    runs.push(new TextRun(Object.assign({}, baseOpts, { text: text.slice(lastIdx) })));
  }
  return runs.length ? runs : [new TextRun(Object.assign({}, baseOpts, { text: text }))];
}

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER };

function hyperlink(label, url, opts) {
  opts = opts || {};
  if (!url) return new TextRun(Object.assign({}, opts, { text: label }));
  return new ExternalHyperlink({
    link: url,
    children: [new TextRun(Object.assign({}, opts, { text: label, style: 'Hyperlink' }))],
  });
}

function buildNameHeader(name) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 60 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: '000000', space: 4 } },
    children: [new TextRun({ text: name, bold: true, size: 36, smallCaps: true, font: 'Arial' })],
  });
}

function buildContactRow(left1, right1, left2, right2, left3, right3) {
  const mkCell = function (children, align) {
    return new TableCell({
      borders: NO_BORDERS,
      width: { size: 4680, type: WidthType.DXA },
      children: [new Paragraph({ alignment: align, children: children })],
    });
  };
  const rows = [
    new TableRow({ children: [mkCell(left1, AlignmentType.LEFT), mkCell(right1, AlignmentType.RIGHT)] }),
    new TableRow({ children: [mkCell(left2, AlignmentType.LEFT), mkCell(right2, AlignmentType.RIGHT)] }),
  ];
  if (left3 || right3) {
    rows.push(new TableRow({
      children: [mkCell(left3 || [], AlignmentType.LEFT), mkCell(right3 || [], AlignmentType.RIGHT)],
    }));
  }
  return new Table({
    columnWidths: [4680, 4680],
    width: { size: 9360, type: WidthType.DXA },
    margins: { top: 20, bottom: 20, left: 0, right: 0 },
    rows: rows,
  });
}

function buildHeadline(title, subtitle) {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 300, after: 80 },
      children: [new TextRun({ text: title, bold: true, smallCaps: true, size: 28, font: 'Arial' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 200 },
      children: [new TextRun({ text: subtitle, bold: true, size: 24, font: 'Arial' })],
    }),
  ];
}

function buildSummary(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 100, after: 200 },
    children: [new TextRun({ text: text, size: 22, font: 'Arial' })],
  });
}

function buildSectionHeading(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 140 },
    keepNext: true,
    keepLines: true,
    children: [new TextRun({ text: text, bold: true, smallCaps: true, size: 26, font: 'Arial' })],
  });
}

function buildSkillsTable(skills) {
  const mkLabel = function (label) {
    return new TableCell({
      borders: NO_BORDERS,
      width: { size: 2400, type: WidthType.DXA },
      children: [new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [new TextRun({ text: label + ':', bold: true, size: 22, font: 'Arial' })],
      })],
    });
  };
  const mkValue = function (value) {
    return new TableCell({
      borders: NO_BORDERS,
      width: { size: 6960, type: WidthType.DXA },
      children: [new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [new TextRun({ text: value, size: 22, font: 'Arial' })],
      })],
    });
  };
  return new Table({
    columnWidths: [2400, 6960],
    width: { size: 9360, type: WidthType.DXA },
    margins: { top: 40, bottom: 40, left: 60, right: 60 },
    rows: skills.map(function (s) {
      return new TableRow({ children: [mkLabel(s.label), mkValue(s.value)] });
    }),
  });
}

function buildExperienceEntry(entry) {
  // keepNext binds every paragraph in an entry to the one after it, and
  // keepLines stops a single paragraph from splitting. Together they force the
  // whole entry to move to the next page rather than break across the boundary.
  // Only the final bullet drops keepNext so the NEXT entry can start a new page.
  const paragraphs = [];
  const locStr = entry.location ? (', ' + entry.location) : '';
  paragraphs.push(new Paragraph({
    spacing: { before: 180, after: 40 },
    keepNext: true,
    keepLines: true,
    tabStops: [{ type: TabStopType.RIGHT, position: 9360 }],
    children: [
      new TextRun({ text: entry.company, bold: true, size: 22, font: 'Arial' }),
      new TextRun({ text: locStr, size: 22, font: 'Arial' }),
      new TextRun({ text: '\t', size: 22 }),
      new TextRun({ text: entry.dates, size: 22, font: 'Arial' }),
    ],
  }));
  paragraphs.push(new Paragraph({
    spacing: { before: 0, after: 80 },
    keepNext: true,
    keepLines: true,
    children: [new TextRun({ text: entry.title, bold: true, size: 22, font: 'Arial' })],
  }));
  if (entry.description) {
    paragraphs.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 0, after: 80 },
      keepNext: true,
      keepLines: true,
      children: parseInline(entry.description, { size: 22, font: 'Arial' }),
    }));
  }
  const bullets = entry.bullets || [];
  for (let i = 0; i < bullets.length; i++) {
    paragraphs.push(new Paragraph({
      spacing: { before: 40, after: 40 },
      keepNext: i < bullets.length - 1,
      keepLines: true,
      numbering: { reference: 'bullet-list', level: 0 },
      children: parseInline(bullets[i], { size: 22, font: 'Arial' }),
    }));
  }
  return paragraphs;
}

function buildEducation(items, certifications) {
  const out = [];
  for (const it of items || []) {
    out.push(new Paragraph({
      spacing: { before: 80, after: 40 },
      keepNext: true,
      keepLines: true,
      children: [new TextRun({ text: it.primary, bold: true, size: 22, font: 'Arial' })],
    }));
    if (it.secondary) {
      out.push(new Paragraph({
        spacing: { before: 0, after: 60 },
        keepLines: true,
        children: [new TextRun({ text: it.secondary, size: 22, font: 'Arial' })],
      }));
    }
  }
  if (certifications && certifications.length) {
    out.push(new Paragraph({
      spacing: { before: 120, after: 40 },
      keepNext: true,
      keepLines: true,
      children: [new TextRun({ text: 'Certifications:', bold: true, size: 22, font: 'Arial' })],
    }));
    for (const c of certifications) {
      out.push(new Paragraph({
        spacing: { before: 20, after: 20 },
        numbering: { reference: 'bullet-list', level: 0 },
        children: [new TextRun({ text: c, size: 22, font: 'Arial' })],
      }));
    }
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv);
  const cfg = JSON.parse(fs.readFileSync(args.config, 'utf8'));

  const c = cfg.contact;
  const left1 = [new TextRun({ text: c.locationLine, size: 22, font: 'Arial' })];
  const right1 = [new TextRun({ text: c.phone, size: 22, font: 'Arial' })];
  const left2 = [hyperlink(c.email, 'mailto:' + c.email, { size: 22, font: 'Arial' })];
  const right2 = c.rightSecondary
    ? [hyperlink(c.rightSecondary.label, c.rightSecondary.url, { size: 22, font: 'Arial' })]
    : [new TextRun({ text: '', size: 22 })];
  // Third contact row: GitHub on the LEFT (under email) and an optional extra
  // link — e.g. Stack Overflow — on the RIGHT (under LinkedIn). With both set the
  // header is a balanced 3-left / 3-right stack; with only GitHub it stays 3/2,
  // never leaving a link hanging alone under LinkedIn.
  const left3 = c.github
    ? [hyperlink(c.github.label, c.github.url, { size: 22, font: 'Arial' })]
    : null;
  const right3 = c.stackOverflow
    ? [hyperlink(c.stackOverflow.label, c.stackOverflow.url, { size: 22, font: 'Arial' })]
    : c.rightTertiary
    ? [hyperlink(c.rightTertiary.label, c.rightTertiary.url, { size: 22, font: 'Arial' })]
    : null;

  const expChildren = [];
  for (const e of cfg.experience) {
    for (const p of buildExperienceEntry(e)) expChildren.push(p);
  }

  const children = [
    buildNameHeader(c.name),
    buildContactRow(left1, right1, left2, right2, left3, right3),
  ];
  for (const h of buildHeadline(cfg.headline.title, cfg.headline.subtitle)) children.push(h);
  children.push(buildSummary(cfg.summary));
  children.push(buildSectionHeading('Technical Skills'));
  children.push(buildSkillsTable(cfg.skills));
  children.push(buildSectionHeading('Professional Experience'));
  for (const p of expChildren) children.push(p);
  children.push(buildSectionHeading('Education / Certifications'));
  for (const p of buildEducation(cfg.education, cfg.certifications)) children.push(p);

  const doc = new Document({
    creator: (cfg.contact && cfg.contact.name) || 'JobHQ',
    title: ((cfg.contact && cfg.contact.name) || 'JobHQ') + ' - Resume',
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
      paragraphStyles: [
        { id: 'Hyperlink', name: 'Hyperlink', basedOn: 'Normal',
          run: { color: '0563C1', underline: { type: UnderlineType.SINGLE } } },
      ],
    },
    numbering: {
      config: [
        {
          reference: 'bullet-list',
          levels: [{
            level: 0,
            format: LevelFormat.BULLET,
            text: '•',
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 540, hanging: 270 } } },
          }],
        },
      ],
    },
    sections: [{
      properties: { page: { margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } },
      children: children,
    }],
  });

  Packer.toBuffer(doc).then(function (buf) {
    fs.mkdirSync(path.dirname(args.out), { recursive: true });
    fs.writeFileSync(args.out, buf);
    console.log('Wrote ' + args.out);
  });
}

main();
