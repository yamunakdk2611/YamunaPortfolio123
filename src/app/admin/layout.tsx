import type { ReactNode } from 'react';
import ReduxProvider from '@/lib/redux/Provider';

/** The data store is only needed by the admin area, so public pages do not download it. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ReduxProvider>{children}</ReduxProvider>;
}
