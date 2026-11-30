import { formatShortDate, todayWIB } from '@/lib/date';
import {
  calculateLeaveDuration,
  dutyTypeLabel,
  formatLeaveDateRange,
  leaveTypeLabel,
  parseDutyReason,
} from '@/lib/leave-labels';
import type { LeaveRequest } from '@/types/leave';
import type { AdminDailyReport } from '@/types/admin-daily-report';

/**
 * Helper ekspor data admin (Izin/Cuti/Sakit, Dinas Luar, Laporan Harian) ke CSV dan PDF.
 * jspdf dimuat secara dinamis saat tombol ekspor ditekan.
 */

const STATUS_ID: Record<string, string> = {
  PENDING: 'Menunggu',
  APPROVED: 'Disetujui',
  VERIFIED: 'Terverifikasi',
  REJECTED: 'Ditolak',
};

const STATUS_TONES: Record<string, { bg: [number, number, number]; fg: [number, number, number] }> = {
  Disetujui: { bg: [209, 250, 229], fg: [4, 120, 87] },
  Terverifikasi: { bg: [209, 250, 229], fg: [4, 120, 87] },
  Menunggu: { bg: [254, 243, 199], fg: [180, 83, 9] },
  Ditolak: { bg: [255, 228, 230], fg: [190, 18, 60] },
};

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

function escapeCsvCell(value: string): string {
  const clean = value.replace(/\r?\n/g, ' ');
  if (/[",]/.test(clean)) {
    return `"${clean.replace(/"/g, '""')}"`;
  }
  return clean;
}

export function exportToCsv(filename: string, headers: string[], rows: string[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map((cell) => escapeCsvCell(cell ?? '')).join(',')),
  ];
  // BOM UTF-8 agar Excel membaca karakter Indonesia dengan benar
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  downloadBlob(blob, filename);
}

interface PdfTableOptions {
  filename: string;
  title: string;
  subtitle?: string;
  filterText?: string;
  summaryText?: string;
  headers: string[];
  rows: string[][];
  statusColIndex?: number;
}

export async function exportToPdf(opts: PdfTableOptions): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTableMod = await import('jspdf-autotable');
  const autoTable = autoTableMod.default ?? autoTableMod.autoTable;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 118, 110); // #0F766E
  doc.text(opts.title, margin, 14);

  let y = 20;
  if (opts.subtitle) {
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(opts.subtitle, margin, y);
    y += 5;
  }
  if (opts.filterText) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Filter: ${opts.filterText}`, margin, y);
    y += 5;
  }
  if (opts.summaryText) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(opts.summaryText, margin, y);
    y += 5;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(printedAt(), pageW - margin, 14, { align: 'right' });

  autoTable(doc, {
    startY: y + 1,
    margin: { left: margin, right: margin, bottom: 12 },
    head: [opts.headers],
    body: opts.rows.length ? opts.rows : [['Tidak ada data untuk filter ini.']],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2,
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
      textColor: [30, 41, 59],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [15, 118, 110],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didParseCell: (data) => {
      if (
        data.section === 'body' &&
        opts.rows.length > 0 &&
        opts.statusColIndex !== undefined &&
        data.column.index === opts.statusColIndex
      ) {
        const val = String(data.cell.raw ?? '');
        const tone = STATUS_TONES[val];
        if (tone) {
          data.cell.styles.fillColor = tone.bg;
          data.cell.styles.textColor = tone.fg;
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.halign = 'center';
        }
      }
    },
  });

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Halaman ${i} dari ${total}`, pageW - margin, pageH - 5, { align: 'right' });
  }

  downloadBlob(doc.output('blob'), opts.filename);
}

/* -------------------------------------------------------------------------- */
/* 1. Pengajuan Izin, Cuti & Sakit                                            */
/* -------------------------------------------------------------------------- */

const LEAVE_HEADERS = [
  'No',
  'NIP',
  'Nama Pegawai',
  'Jenis',
  'Tanggal',
  'Durasi',
  'Alasan / Keterangan',
  'Status',
  'Catatan Penolakan',
];

function leaveRowsToCells(leaves: LeaveRequest[]): string[][] {
  return leaves.map((lv, i) => [
    String(i + 1),
    lv.nip,
    lv.employeeName,
    leaveTypeLabel(lv.type),
    formatLeaveDateRange(lv),
    calculateLeaveDuration(lv),
    lv.reason || '-',
    STATUS_ID[lv.status] ?? lv.status,
    lv.rejectionReason || '-',
  ]);
}

export function exportLeavesCsv(leaves: LeaveRequest[]) {
  exportToCsv(`pengajuan-izin-cuti_${todayWIB()}.csv`, LEAVE_HEADERS, leaveRowsToCells(leaves));
}

export async function exportLeavesPdf(
  leaves: LeaveRequest[],
  meta: { filterText?: string; summaryText?: string } = {},
) {
  await exportToPdf({
    filename: `pengajuan-izin-cuti_${todayWIB()}.pdf`,
    title: 'REKAP PENGAJUAN CUTI, IZIN & SAKIT PEGAWAI',
    subtitle: 'RSUD Kesehatan Kerja Provinsi Jawa Barat',
    filterText: meta.filterText,
    summaryText: meta.summaryText,
    headers: LEAVE_HEADERS,
    rows: leaveRowsToCells(leaves),
    statusColIndex: 7,
  });
}

/* -------------------------------------------------------------------------- */
/* 2. Pengajuan Dinas Luar                                                    */
/* -------------------------------------------------------------------------- */

const DUTY_HEADERS = [
  'No',
  'NIP',
  'Nama Pegawai',
  'Kategori Dinas',
  'Lokasi Tujuan',
  'Tanggal',
  'Durasi',
  'Jam Tugas',
  'Agenda',
  'Status',
];

function dutyRowsToCells(duties: LeaveRequest[]): string[][] {
  return duties.map((d, i) => {
    const { location, agenda, time } = parseDutyReason(d.reason);
    return [
      String(i + 1),
      d.nip,
      d.employeeName,
      dutyTypeLabel(d.type),
      location || '-',
      formatLeaveDateRange(d),
      calculateLeaveDuration(d),
      time || '-',
      agenda || '-',
      STATUS_ID[d.status] ?? d.status,
    ];
  });
}

export function exportDutyCsv(duties: LeaveRequest[]) {
  exportToCsv(`pengajuan-dinas_${todayWIB()}.csv`, DUTY_HEADERS, dutyRowsToCells(duties));
}

export async function exportDutyPdf(
  duties: LeaveRequest[],
  meta: { filterText?: string; summaryText?: string } = {},
) {
  await exportToPdf({
    filename: `pengajuan-dinas_${todayWIB()}.pdf`,
    title: 'REKAP PERMOHONAN DINAS LUAR PEGAWAI',
    subtitle: 'RSUD Kesehatan Kerja Provinsi Jawa Barat',
    filterText: meta.filterText,
    summaryText: meta.summaryText,
    headers: DUTY_HEADERS,
    rows: dutyRowsToCells(duties),
    statusColIndex: 9,
  });
}

/* -------------------------------------------------------------------------- */
/* 3. Laporan Harian Pegawai                                                  */
/* -------------------------------------------------------------------------- */

const REPORT_HEADERS = [
  'No',
  'Tanggal',
  'NIP',
  'Nama Pegawai',
  'Judul Laporan',
  'Jam Kerja',
  'Uraian Aktivitas',
  'Jumlah Foto',
  'Status',
];

function dailyReportRowsToCells(reports: AdminDailyReport[]): string[][] {
  return reports.map((r, i) => [
    String(i + 1),
    formatShortDate(r.date),
    r.employee.nip,
    r.employee.name,
    r.title,
    `${r.startTime.slice(0, 5)}-${r.endTime.slice(0, 5)}`,
    r.content || '-',
    String(r.photos?.length ?? 0),
    STATUS_ID[r.status] ?? r.status,
  ]);
}

export function exportDailyReportsCsv(
  reports: AdminDailyReport[],
  meta: { from: string; to: string },
) {
  const range = meta.from === meta.to ? meta.from : `${meta.from}_sd_${meta.to}`;
  exportToCsv(
    `laporan-harian_${range}.csv`,
    REPORT_HEADERS,
    dailyReportRowsToCells(reports),
  );
}

export async function exportDailyReportsPdf(
  reports: AdminDailyReport[],
  meta: { from: string; to: string; filterText?: string; summaryText?: string },
) {
  const range = meta.from === meta.to ? meta.from : `${meta.from}_sd_${meta.to}`;
  const periodLabel =
    meta.from === meta.to
      ? formatShortDate(meta.from)
      : `${formatShortDate(meta.from)} s/d ${formatShortDate(meta.to)}`;

  await exportToPdf({
    filename: `laporan-harian_${range}.pdf`,
    title: 'REKAP LAPORAN HARIAN PEGAWAI',
    subtitle: `Periode: ${periodLabel} • RSUD Kesehatan Kerja Provinsi Jawa Barat`,
    filterText: meta.filterText,
    summaryText: meta.summaryText,
    headers: REPORT_HEADERS,
    rows: dailyReportRowsToCells(reports),
    statusColIndex: 8,
  });
}
