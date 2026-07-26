import './globals.css';
import React from 'react';
import Providers from '@/components/providers/Providers';

export const metadata = {
  title: 'StockSphere',
  description: 'Inventory, in full view.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 min-h-screen antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
