import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import { EnglishDigitsGuard } from '@/components/ui/EnglishDigitsGuard';
import './globals.css';

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'الأمين | نظام سحابي متكامل لإدارة محلات الذهب',
  description:
    'منصة الأمين السحابية لإدارة محلات الذهب والمجوهرات: فواتير البيع، الكسر، البضاعة، المصاريف، وصندوق الكاش والوزن بدقة عالية.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={ibmArabic.variable}>
      <body className="font-sans antialiased bg-[#FAF8F4] text-[#1E242B] selection:bg-[#C59B27]/20 selection:text-[#1E242B]">
        <EnglishDigitsGuard />
        {children}
      </body>
    </html>
  );
}
