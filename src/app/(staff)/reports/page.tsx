import { redirect } from 'next/navigation';

export default function ReportsRedirectPage() {
  redirect('/info?tab=reports');
}
