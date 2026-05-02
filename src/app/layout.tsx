import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Toaster } from '@/components/ui/toaster'
import './globals.css'

const geist = localFont({
  src:      './fonts/GeistVF.woff',
  variable: '--font-geist',
  weight:   '100 900',
})

const geistMono = localFont({
  src:      './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight:   '100 900',
})

// Instrument Serif loaded from Google Fonts via CSS or CDN — using fallback serif for build
const instrumentSerif = localFont({
  src:      './fonts/GeistVF.woff', // fallback — replace with actual Instrument Serif font file
  variable: '--font-instrument-serif',
  weight:   '400',
})

export const metadata: Metadata = {
  title:       'StudyPlanner — AI-powered schedule for students',
  description: 'Let AI agents plan your week, estimate task duration, and keep you on track.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`${geist.variable} ${geistMono.variable} antialiased`}>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
