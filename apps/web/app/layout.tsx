import './globals.css';
import Navbar from './components/Navbar';
import React from 'react';

export const metadata = {
  title: 'KeyMouse IT — AI Voice Knowledge Assistant',
  description: 'Voice-based AI assistant for KeyMouse IT powered by PostgreSQL, pgvector, and ElevenLabs Conversational AI.',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico?v=3" />
      </head>
      <body>
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
