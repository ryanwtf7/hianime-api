'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LiveSearch from './LiveSearch';
import ThemeToggle from './ThemeToggle';

const links = [
  { href: '/', label: 'Home' },
  { href: '/trending', label: 'Trending' },
  { href: '/watchlist', label: 'Bookmark' },
];

export default function Navbar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-base/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-3 sm:px-5">
        <Link href="/" className="shrink-0 text-xl font-extrabold tracking-tight text-ink">
          Hi<span className="text-pastel">nime</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                isActive(link.href) ? 'bg-pastel text-[#111111]' : 'text-muted hover:text-ink'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-1 justify-center px-1">
          <LiveSearch />
        </div>

        <ThemeToggle />
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto px-3 pb-2 md:hidden">
        {links.map(link => (
          <Link
            key={link.href}
            href={link.href}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
              isActive(link.href) ? 'bg-pastel text-[#111111]' : 'text-muted hover:text-ink'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
