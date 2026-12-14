import { OpsHeader } from '@/components/ops/header';

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OpsHeader />
      {children}
    </>
  );
}
