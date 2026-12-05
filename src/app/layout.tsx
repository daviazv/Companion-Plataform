import type { ReactNode } from 'react';
import { brand } from '@/config/brand';
import { Theme } from './theme';
import './globals.css';
import './companion.css';
import './inbox.css';
import './studio.css';

export const metadata = { title: brand.name, description: brand.tagline };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body><Theme/>{children}</body></html>;
}
