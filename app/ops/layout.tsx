import type { Metadata } from 'next';
import './ops.css';

export const metadata: Metadata = {
  title: { default: 'Operations', template: '%s · Elenor operations' },
  robots: { index: false, follow: false },
};

export default function OpsRoot({ children }: { children: React.ReactNode }) {
  return children;
}
