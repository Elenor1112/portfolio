import { redirect } from 'next/navigation';

/* The launcher was retired; /ops opens the status board. */
export default function OpsHome() {
  redirect('/ops/status');
}
