import {
  STATUS_LABEL,
  WORK_TYPE_LABEL,
  formatDuration,
  formatTimeWIB,
  type AttendanceDayRow,
  type RecapFilters,
  type RecapSummary,
} from '@/lib/attendance-recap';
import { formatShortDate } from '@/lib/date';
import type { AttendanceStatus } from '@/types/attendance';

export type CheckOutState =
  | { kind: 'done'; time: string; status: AttendanceStatus; label: string }
  | { kind: 'pending'; label: string } // masih bekerja / belum check-out
  | { kind: 'missed'; label: string } // shift berakhir tanpa check-out (ditandai cron)
  | { kind: 'none'; label: string }; // tidak ada record sama sekali

/**
 * Status kolom "Pulang". Selama pegawai belum check-out, TIDAK ada status
 * Pulang Awal / Tepat Waktu; baru muncul setelah ada record check-out.
 */
export function describeCheckOut(row: AttendanceDayRow): CheckOutState {
  if (row.checkOut) {
    return {
      kind: 'done',
      time: formatTimeWIB(row.checkOut.serverTime),
      status: row.checkOut.status,
      label: STATUS_LABEL[row.checkOut.status] ?? row.checkOut.status,
    };
  }
  if (row.checkIn) {
    if (row.records.some((r) => r.status === 'incomplete')) {
      return { kind: 'missed', label: 'Tidak check-out' };
    }
    return { kind: 'pending', label: 'Belum pulang' };
  }
  return { kind: 'none', label: '-' };
}

/** Label penanda gabungan satu baris untuk ekspor. */
function reviewLabel(row: AttendanceDayRow): string {
  if (row.records.some((r) => r.reviewStatus === 'suspicious')) return 'Mencurigakan';
  if (row.flagged) return 'Ditandai sistem';
  if (row.records.some((r) => r.reviewStatus === 'valid')) return 'Valid';
  return '-';
}

/* -------------------------------------------------------------------------- */
/* Data tabel bersama (Excel & PDF)                                            */
/* -------------------------------------------------------------------------- */

type Tone = AttendanceStatus | 'pending' | 'missed' | 'none';

// bg/fg dalam hex tanpa '#'
const TONES: Record<Tone, { bg: string; fg: string }> = {
  ontime: { bg: 'D1FAE5', fg: '047857' },
  late: { bg: 'FEF3C7', fg: 'B45309' },
  early_leave: { bg: 'FFEDD5', fg: 'C2410C' },
  outside_with_note: { bg: 'E0F2FE', fg: '0369A1' },
  incomplete: { bg: 'FFE4E6', fg: 'BE123C' },
  pending: { bg: 'F1F5F9', fg: '475569' },
  missed: { bg: 'FFE4E6', fg: 'BE123C' },
  none: { bg: 'FFFFFF', fg: '475569' },
};

const HEADERS = [
  'No',
  'Tanggal',
  'NIP',
  'Nama',
  'Shift',
  'Mode Kerja',
  'Jam Masuk',
  'Status Masuk',
  'Jam Pulang',
  'Status Pulang',
  'Durasi',
  'Penanda',
];

const IDX_STATUS_IN = 7;
const IDX_STATUS_OUT = 9;

export interface RecapExportMeta {
  from: string;
  to: string;
  categoryName?: string;
  filters: RecapFilters;
}

interface TableRow {
  cells: string[];
  inTone: Tone;
  outTone: Tone;
}

function toTableRows(rows: AttendanceDayRow[]): TableRow[] {
  return rows.map((row, i) => {
    const out = describeCheckOut(row);
    const inStatusText = row.checkIn
      ? (STATUS_LABEL[row.checkIn.status] ?? row.checkIn.status)
      : '-';

    return {
      cells: [
        String(i + 1),
        formatShortDate(row.date),
        row.employee.nip,
        row.employee.name,
        row.shiftName ?? '-',
        row.workTypes.length ? row.workTypes.map((w) => WORK_TYPE_LABEL[w]).join(' / ') : '-',
        row.checkIn ? formatTimeWIB(row.checkIn.serverTime) : '-',
        inStatusText,
        out.kind === 'done' ? out.time : '-',
        out.label,
        formatDuration(row.durationMin),
        reviewLabel(row),
      ],
      inTone: row.checkIn ? row.checkIn.status : 'none',
      outTone: out.kind === 'done' ? out.status : out.kind,
    };
  });
}

function periodText(meta: RecapExportMeta): string {
  return meta.from === meta.to
    ? formatShortDate(meta.from)
    : `${formatShortDate(meta.from)} s/d ${formatShortDate(meta.to)}`;
}

function filterText(meta: RecapExportMeta): string {
  const parts: string[] = [];
  if (meta.categoryName) parts.push(`Kategori: ${meta.categoryName}`);
  if (meta.filters.search.trim()) parts.push(`Cari: "${meta.filters.search.trim()}"`);
  if (meta.filters.status) parts.push(`Status: ${STATUS_LABEL[meta.filters.status]}`);
  if (meta.filters.workType) parts.push(`Mode: ${WORK_TYPE_LABEL[meta.filters.workType]}`);
  if (meta.filters.flaggedOnly) parts.push('Hanya yang ditandai');
  return parts.length ? parts.join(' | ') : 'Semua data';
}

function summaryText(s: RecapSummary): string {
  return (
    `Total hadir: ${s.hadir} | Terlambat: ${s.terlambat} | Pulang awal: ${s.pulangAwal}` +
    ` | Tidak lengkap: ${s.tidakLengkap} | Ditandai: ${s.ditandai}`
  );
}

function fileName(meta: RecapExportMeta, ext: 'xlsx' | 'pdf'): string {
  const range = meta.from === meta.to ? meta.from : `${meta.from}_sd_${meta.to}`;
  return `rekap-absensi_${range}.${ext}`;
}

function printedAt(): string {
  const s = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'long',
    timeStyle: 'short',
    hour12: false,
  }).format(new Date());
  return `Dicetak: ${s} WIB`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* -------------------------------------------------------------------------- */
/* Excel                                                                       */
/* -------------------------------------------------------------------------- */

/** Membuat isi file .xlsx (dipisah dari proses unduh agar mudah dites). */
export async function buildRecapWorkbook(
  rows: AttendanceDayRow[],
  summary: RecapSummary,
  meta: RecapExportMeta,
): Promise<ArrayBuffer> {
  const mod = await import('exceljs');
  const ExcelJS = mod.default ?? mod;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Sistem Absensi RSKK';
  wb.created = new Date();
  const ws = wb.addWorksheet('Rekap Absensi', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const colCount = HEADERS.length;
  const lastCol = String.fromCharCode(64 + colCount); // 12 kolom -> 'L'
  const widths = [5, 14, 18, 28, 14, 13, 11, 17, 11, 17, 11, 17];
  ws.columns = widths.map((width) => ({ width }));

  const addInfoRow = (text: string, opts: { bold?: boolean; size?: number; color?: string }) => {
    const r = ws.addRow([text]);
    ws.mergeCells(`A${r.number}:${lastCol}${r.number}`);
    r.getCell(1).font = {
      bold: opts.bold ?? false,
      size: opts.size ?? 10,
      color: { argb: `FF${opts.color ?? '334155'}` },
    };
    r.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };
    return r;
  };

  const title = addInfoRow('REKAP ABSENSI PEGAWAI', { bold: true, size: 15, color: '0F766E' });
  title.height = 26;
  addInfoRow(`Periode: ${periodText(meta)}`, { bold: true, size: 11 });
  addInfoRow(`Filter: ${filterText(meta)}`, {});
  addInfoRow(summaryText(summary), { bold: true });
  addInfoRow(printedAt(), { size: 9, color: '94A3B8' });
  ws.addRow([]);

  // Header tabel
  const headerRow = ws.addRow(HEADERS);
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF0B5C56' } },
      bottom: { style: 'thin', color: { argb: 'FF0B5C56' } },
      left: { style: 'thin', color: { argb: 'FF0B5C56' } },
      right: { style: 'thin', color: { argb: 'FF0B5C56' } },
    };
  });
  const headerNo = headerRow.number;

  // Data
  const border = { style: 'thin' as const, color: { argb: 'FFE2E8F0' } };
  const table = toTableRows(rows);

  table.forEach((t, i) => {
    const r = ws.addRow(t.cells);
    r.height = 18;
    r.eachCell((cell, col) => {
      cell.font = { size: 10, color: { argb: 'FF1E293B' } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col === 4 || col === 5 ? 'left' : 'center',
      };
      cell.border = { top: border, bottom: border, left: border, right: border };
      if (i % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    });
    // NIP sebagai teks agar angka 0 di depan tidak hilang
    r.getCell(3).numFmt = '@';

    const paint = (colIdx: number, tone: Tone) => {
      if (tone === 'none') return;
      const cell = r.getCell(colIdx + 1);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${TONES[tone].bg}` } };
      cell.font = { size: 10, bold: true, color: { argb: `FF${TONES[tone].fg}` } };
    };
    paint(IDX_STATUS_IN, t.inTone);
    paint(IDX_STATUS_OUT, t.outTone);

    if (t.cells[11] === 'Mencurigakan' || t.cells[11] === 'Ditandai sistem') {
      r.getCell(12).font = { size: 10, bold: true, color: { argb: 'FFBE123C' } };
    }
  });

  if (table.length === 0) {
    const r = ws.addRow(['Tidak ada data untuk filter ini.']);
    ws.mergeCells(`A${r.number}:${lastCol}${r.number}`);
    r.getCell(1).alignment = { horizontal: 'center' };
    r.getCell(1).font = { italic: true, color: { argb: 'FF94A3B8' } };
  } else {
    ws.autoFilter = { from: { row: headerNo, column: 1 }, to: { row: headerNo + table.length, column: colCount } };
  }

  // Header tabel tetap terlihat saat scroll
  ws.views = [{ state: 'frozen', ySplit: headerNo }];

  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

export async function exportRecapExcel(
  rows: AttendanceDayRow[],
  summary: RecapSummary,
  meta: RecapExportMeta,
): Promise<void> {
  const buffer = await buildRecapWorkbook(rows, summary, meta);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, fileName(meta, 'xlsx'));
}

/* -------------------------------------------------------------------------- */
/* PDF                                                                         */
/* -------------------------------------------------------------------------- */

function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
}

/** Membuat dokumen PDF (dipisah dari proses unduh agar mudah dites). */
export async function buildRecapPdf(
  rows: AttendanceDayRow[],
  summary: RecapSummary,
  meta: RecapExportMeta,
) {
  const { jsPDF } = await import('jspdf');
  const autoTableMod = await import('jspdf-autotable');
  const autoTable = autoTableMod.default ?? autoTableMod.autoTable;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 10;

  // Judul
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...hexToRgb('0F766E'));
  doc.text('REKAP ABSENSI PEGAWAI', margin, 14);

  doc.setFontSize(10);
  doc.setTextColor(...hexToRgb('334155'));
  doc.text(`Periode: ${periodText(meta)}`, margin, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Filter: ${filterText(meta)}`, margin, 25);
  doc.setFont('helvetica', 'bold');
  doc.text(summaryText(summary), margin, 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...hexToRgb('94A3B8'));
  doc.text(printedAt(), pageW - margin, 14, { align: 'right' });

  const table = toTableRows(rows);

  autoTable(doc, {
    startY: 34,
    margin: { left: margin, right: margin, bottom: 12 },
    head: [HEADERS],
    body: table.length ? table.map((t) => t.cells) : [['Tidak ada data untuk filter ini.']],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 1.8,
      lineColor: hexToRgb('E2E8F0'),
      lineWidth: 0.1,
      textColor: hexToRgb('1E293B'),
      valign: 'middle',
    },
    headStyles: {
      fillColor: hexToRgb('0F766E'),
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: { fillColor: hexToRgb('F8FAFC') },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { halign: 'center', cellWidth: 24 },
      2: { halign: 'center', cellWidth: 28 },
      3: { halign: 'left', cellWidth: 'auto' },
      4: { halign: 'left', cellWidth: 22 },
      5: { halign: 'center', cellWidth: 22 },
      6: { halign: 'center', cellWidth: 17 },
      7: { halign: 'center', cellWidth: 26 },
      8: { halign: 'center', cellWidth: 17 },
      9: { halign: 'center', cellWidth: 26 },
      10: { halign: 'center', cellWidth: 17 },
      11: { halign: 'center', cellWidth: 26 },
    },
    didParseCell: (data) => {
      if (data.section !== 'body' || table.length === 0) return;
      const t = table[data.row.index];
      if (!t) return;
      const tone =
        data.column.index === IDX_STATUS_IN
          ? t.inTone
          : data.column.index === IDX_STATUS_OUT
            ? t.outTone
            : null;
      if (tone && tone !== 'none') {
        data.cell.styles.fillColor = hexToRgb(TONES[tone].bg);
        data.cell.styles.textColor = hexToRgb(TONES[tone].fg);
        data.cell.styles.fontStyle = 'bold';
      }
      if (
        data.column.index === 11 &&
        (t.cells[11] === 'Mencurigakan' || t.cells[11] === 'Ditandai sistem')
      ) {
        data.cell.styles.textColor = hexToRgb('BE123C');
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  // Nomor halaman "Halaman i dari n"
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...hexToRgb('94A3B8'));
    doc.text(`Halaman ${i} dari ${total}`, pageW - margin, pageH - 5, { align: 'right' });
  }

  return doc;
}

export async function exportRecapPdf(
  rows: AttendanceDayRow[],
  summary: RecapSummary,
  meta: RecapExportMeta,
): Promise<void> {
  const doc = await buildRecapPdf(rows, summary, meta);
  downloadBlob(doc.output('blob'), fileName(meta, 'pdf'));
}
