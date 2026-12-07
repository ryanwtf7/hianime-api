import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'Hinime — Watch Anime Sub & Dub',
  description:
    'Hinime is a fast anime streaming frontend. Browse spotlight picks, trending shows, latest episodes, and keep your own watchlist.',
};

const themeScript = `
try {
  var stored = localStorage.getItem('hinime:theme');
  if (stored === 'light') document.documentElement.classList.add('light');
} catch (error) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-base text-ink antialiased">
        <Navbar />
        <main className="mx-auto w-full max-w-[1400px] px-3 pb-12 pt-4 sm:px-5">{children}</main>
        <footer className="border-t border-line py-8 text-center text-xs text-muted">
          <p className="font-semibold text-ink">
            Hi<span className="text-pastel">nime</span>
          </p>
          <p className="mt-1">Streaming anime Sub &amp; Dub — no ads, just anime.</p>
          <p className="mt-2">
            Powered by{' '}
            <a
              href="https://github.com/6ickzone"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-pastel hover:underline"
            >
              6ickzone
            </a>
          </p>
        </footer>
      </body>
    </html>
  );
}
