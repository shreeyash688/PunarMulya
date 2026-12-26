import { Link } from 'react-router-dom';
import { Camera, ChevronRight, History, MapPin, Package } from 'lucide-react';
import { summary, scans } from '../data/sample';
import { useAuth } from '../auth/AuthProvider';
import { rupees } from '../lib/format';
import { ButtonLink, Card, EmptyState, SampleBadge, StatusTag } from '../components/ui';

const quickActions = [
  { to: '/inventory', icon: Package, label: 'View your inventory' },
  { to: '/recyclers', icon: MapPin, label: 'Find a verified recycler' },
  { to: '/history', icon: History, label: 'See past scans' },
];

export default function Dashboard() {
  const { profile } = useAuth();
  const firstName = profile?.full_name?.split(/\s+/)[0] ?? '';

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <h1 className="text-4xl">{firstName ? `Hi, ${firstName}` : 'Welcome'}</h1>
          <div className="mt-2">
            <SampleBadge>Sample data until the dashboard is connected</SampleBadge>
          </div>
        </div>
        <ButtonLink to="/scan" className="px-6 py-3 text-lg">
          <Camera size={20} aria-hidden="true" /> Scan a device
        </ButtonLink>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-8">
        <section aria-labelledby="value-heading">
          <h2 id="value-heading" className="sr-only">
            Estimated material value
          </h2>
          <p className="num break-words text-6xl leading-none tracking-tight sm:text-7xl">
            {rupees(summary.total_material_value)}
          </p>
          <p className="mt-3 text-muted">
            Approximate recoverable material value across your scans. It is an estimate, not a selling price.
          </p>

          <dl className="mt-6 grid grid-cols-3 gap-2 rounded-3xl bg-mustard p-5">
            {[
              ['Devices', summary.total_devices],
              ['Scans', summary.total_scans],
              ['Handovers', summary.total_recycling_records],
            ].map(([label, n]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt>{label}</dt>
                <dd className="num text-4xl font-medium">{n}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="recent-heading">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 id="recent-heading" className="text-2xl">
              Recent scans
            </h2>
            <Link to="/history" className="text-forest underline-offset-4 hover:underline">
              View all
            </Link>
          </div>

          {scans.length === 0 ? (
            <EmptyState
              title="No scans yet"
              message="Scan a device to see its detected parts and estimated value here."
              action={<ButtonLink to="/scan">Scan a device</ButtonLink>}
            />
          ) : (
            <ul className="space-y-3">
              {scans.map((s) => (
                <li key={s.id}>
                  <Card>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 text-xl font-medium">{s.device}</h3>
                      <StatusTag status={s.status} />
                    </div>
                    <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-ink/10 pt-3">
                      <p className="text-muted">
                        {s.parts}
                        <br />
                        {s.date}
                      </p>
                      <p className="num text-2xl">{s.value === null ? 'Not estimated' : `≈ ${rupees(s.value)}`}</p>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="actions-heading">
          <h2 id="actions-heading" className="mb-4 text-2xl">
            Quick actions
          </h2>
          <ul className="divide-y divide-ink/10">
            {quickActions.map(({ to, icon: Icon, label }) => (
              <li key={to}>
                <Link to={to} className="flex w-full items-center gap-3 py-4 text-lg hover:text-forest">
                  <Icon size={18} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
