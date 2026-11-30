import "./globals.css";
import localFont from "next/font/local";

const plusJakartaSans = localFont({
  src: [
    {
      path: "./fonts/PlusJakartaSans-latin-ext.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "./fonts/PlusJakartaSans-latin.woff2",
      weight: "200 800",
      style: "normal",
    },
  ],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata = {
  title: 'Presensi RSUD Kesehatan Kerja Provinsi Jawa Barat | RSKK',
  description:
    'Sistem Informasi Presensi, Geofencing, dan Manajemen Kehadiran Pegawai RSUD Kesehatan Kerja Provinsi Jawa Barat.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
