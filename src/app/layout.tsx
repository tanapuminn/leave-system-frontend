import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import NavigationProgress from '@/components/ui/NavigationProgress';

const geist = Geist({ variable: '--font-geist', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ระบบการลาออนไลน์ | โรงเรียน',
  description: 'ระบบจัดการวันลาสำหรับครูและบุคลากร',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${geist.variable} h-full`}>
      <body className="min-h-full bg-gray-50 antialiased">
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
