import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TENTEN PUZZLE',
  description: 'ルール推測系計算パズルゲーム「TENTEN PUZZLE」',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="nocturne-canvas min-h-screen overflow-x-hidden antialiased selection:bg-[#d6bc84]/30 selection:text-[#f5f0e4]">
        {children}
      </body>
    </html>
  );
}
