import './globals.css';
import React from 'react';

export const metadata = {
  title: 'Manufacturing Inventory Management',
  description: 'Enterprise Shop-Floor Inventory & WIP Management App',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-900 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
