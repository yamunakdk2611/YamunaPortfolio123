import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';

import { SITE } from '@/features/site/config';
import { cn } from '@/lib/utils';
import ReduxProvider from '@/lib/redux/Provider';

import './globals.css';

const geist = localFont({
  src: './fonts/Geist-100-900.woff2',
  variable: '--font-geist',
  weight: '100 900',
  display: 'swap',
});

const syne = localFont({
  src: './fonts/Syne-400-800.woff2',
  variable: '--font-syne',
  weight: '400 800',
  display: 'swap',
});

const outfit = localFont({
  src: './fonts/Outfit-100-900.woff2',
  variable: '--font-outfit',
  weight: '100 900',
  display: 'swap',
});

const yellowtail = localFont({
  src: './fonts/Yellowtail-400.woff2',
  variable: '--font-yellowtail',
  weight: '400',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${SITE.name} | ${SITE.role}`,
  description: SITE.description,
  icons: {
    apple: '/icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/**
 * Initialize theme and saved gradients before the first paint.
 */
const bootScript = `
(function () {
  try {
    var root = document.documentElement;

    var config = JSON.parse(
      localStorage.getItem('portfolio-config') || 'null'
    );

    var look = config && config.look ? config.look : {};

    var theme = localStorage.getItem('theme') || look.theme || 'dark';

    if (theme !== 'light' && theme !== 'dark') {
      theme = 'dark';
    }

    root.setAttribute('data-theme', theme);

    [
      ['--g1', look.g1],
      ['--g2', look.g2]
    ].forEach(function (item) {
      if (
        typeof item[1] === 'string' &&
        /^#[0-9a-fA-F]{6}$/.test(item[1])
      ) {
        root.style.setProperty(item[0], item[1]);
      }
    });
  } catch (error) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        'font-sans',
        geist.variable,
        syne.variable,
        outfit.variable,
        yellowtail.variable,
      )}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: bootScript,
          }}
        />
      </head>

      <body className="min-h-screen antialiased [html.has-cursor_&]:!cursor-none [html.has-cursor_&_*]:!cursor-none">
        <noscript>
          <p className="p-8 text-center">
            This portfolio needs JavaScript to display its content.
          </p>
        </noscript>

        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}
