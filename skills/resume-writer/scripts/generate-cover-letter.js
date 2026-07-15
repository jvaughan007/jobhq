#!/usr/bin/env node
// Generate a T-style cover letter .docx (JobHQ house template).
// Usage: node generate-cover-letter.js --config <path> --out <path>

const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, BorderStyle, WidthType, UnderlineType,
} = require('docx');

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--config') out.config = argv[++i];
    else if (a === '--out') out.out = argv[++i];
  }
  if (!out.config || !out.out) {
    console.error('Usage: generate-cover-letter.js --config <json> --out <docx>');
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

function P(text, opts) {
  opts = opts || {};
  return new Paragraph({
    alignment: opts.alignment || AlignmentType.LEFT,
    spacing: opts.spacing || { before: 120, after: 120 },
    children: parseInline(text, { size: 22, font: 'Arial' }),
  });
}

function mkCell(text, opts) {
  opts = opts || {};
  return new TableCell({
    borders: NO_BORDERS,
    width: { size: opts.width || 4680, type: WidthType.DXA },
    children: [new Paragraph({
      spacing: { before: 80, after: 80 },
      children: parseInline(text, { size: 22, font: 'Arial' }),
    })],
  });
}

function main() {
  const args = parseArgs(process.argv);
  const cfg = JSON.parse(fs.readFileSync(args.config, 'utf8'));

  const headerRows = [
    new TableRow({
      children: [
        new TableCell({
          borders: NO_BORDERS,
          width: { size: 4680, type: WidthType.DXA },
          children: [new Paragraph({
            spacing: { before: 60, after: 60 },
            children: [new TextRun({ text: 'Your Requirements', bold: true, size: 22, font: 'Arial' })],
          })],
        }),
        new TableCell({
          borders: NO_BORDERS,
          width: { size: 4680, type: WidthType.DXA },
          children: [new Paragraph({
            spacing: { before: 60, after: 60 },
            children: [new TextRun({ text: 'My Qualifications', bold: true, size: 22, font: 'Arial' })],
          })],
        }),
      ],
    }),
  ];

  for (const row of cfg.matrix) {
    headerRows.push(new TableRow({
      children: [mkCell('**' + row.requirement + '**'), mkCell(row.qualification)],
    }));
  }

  const matrixTable = new Table({
    columnWidths: [4680, 4680],
    width: { size: 9360, type: WidthType.DXA },
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    rows: headerRows,
  });

  const children = [];
  if (cfg.dateLine) children.push(P('**' + cfg.dateLine + '**'));
  if (cfg.recipientBlock) {
    for (const line of cfg.recipientBlock) {
      children.push(new Paragraph({
        spacing: { before: 40, after: 40 },
        children: parseInline(line, { size: 22, font: 'Arial' }),
      }));
    }
  }
  children.push(P('**' + cfg.salutation + '**', { spacing: { before: 200, after: 200 } }));
  for (const para of cfg.openingParagraphs) {
    children.push(P(para, { alignment: AlignmentType.JUSTIFIED }));
  }
  children.push(matrixTable);
  for (const para of cfg.closingParagraphs) {
    children.push(P(para, { alignment: AlignmentType.JUSTIFIED, spacing: { before: 200, after: 160 } }));
  }
  children.push(P('Sincerely,', { spacing: { before: 240, after: 80 } }));
  children.push(P('**' + cfg.signature + '**', { spacing: { before: 80, after: 0 } }));

  const doc = new Document({
    creator: (cfg.name) || 'JobHQ',
    title: (cfg.name || 'JobHQ') + ' - Cover Letter',
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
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
