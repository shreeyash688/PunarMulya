import { useState } from 'react';
import { LogOut, RefreshCw, RotateCcw } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import Dialog from '../components/Dialog';
import { Button, Card, PageHeader, SampleBadge } from '../components/ui';
import { USE_MOCK } from '../lib/config';
import { capitalise, formatDate } from '../lib/format';

export default function Profile() {
  const { profile, reloadProfile, signOut } = useAuth();
  const [confirmReset, setConfirmReset] = useState(false);

  // RequireProfile guarantees a loaded profile here.
  const rows = [
    ['Full name', profile.full_name],
    ['Email', profile.email],
    ['Account type', capitalise(profile.role)],
    ['Account status', profile.is_active ? 'Active' : 'Inactive'],
    ['Member since', formatDate(profile.created_at, { long: true })],
  ];

  async function handleReset() {
    const { resetSampleData } = await import('../mock/db');
    resetSampleData();
    await signOut();
  }

  return (
    <>
      <PageHeader title="Profile" description="Your account details." />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex flex-wrap items-center gap-4">
            <span
              className="grid size-16 shrink-0 place-items-center rounded-full bg-ink text-3xl font-medium text-white"
              aria-hidden="true"
            >
              {profile.full_name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="break-words text-2xl">{profile.full_name}</h2>
              <p className="break-all text-muted">{profile.email}</p>
            </div>
          </div>

          <dl className="mt-8 divide-y divide-ink/10 border-t border-ink/10">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
                <dt className="text-muted">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-6 text-sm text-muted">Changing your name or email isn’t available yet.</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={reloadProfile}>
              <RefreshCw size={16} aria-hidden="true" /> Refresh
            </Button>
            <Button variant="ghost" onClick={signOut}>
              <LogOut size={16} aria-hidden="true" /> Sign out
            </Button>
          </div>
        </Card>

        <div className="space-y-8">
          <Card>
            <h2 className="text-xl font-medium">About the estimates</h2>
            <p className="mt-2 text-muted">
              Material values in PunarMulya are approximate. They use reference weights, recovery rates and prices, not
              measurements of your device, and they are not selling prices or recycler offers.
            </p>
          </Card>

          {USE_MOCK && (
            <Card>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-medium">Sample data</h2>
                <SampleBadge>Sample mode</SampleBadge>
              </div>
              <p className="mt-2 text-muted">
                Your devices, scans and handovers are stored in this browser only. Reset to start again with an empty
                account.
              </p>
              <Button variant="dangerGhost" className="mt-4" onClick={() => setConfirmReset(true)}>
                <RotateCcw size={16} aria-hidden="true" /> Reset sample data
              </Button>
            </Card>
          )}
        </div>
      </div>

      {USE_MOCK && (
        <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset sample data?">
          <p>All sample devices, scans, estimates and handovers in this browser will be deleted, and you will be signed out.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleReset}>
              Reset and sign out
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
