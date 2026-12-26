import { Camera, ChevronRight, MapPin, Package, Recycle } from 'lucide-react';
import { user, summary, scans } from '../data/sample';

const rupees = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);
const pages = ['Dashboard', 'Scan', 'Inventory', 'Recyclers', 'History'];
const tags = { completed: 'bg-sage text-forest', failed: 'bg-clay text-white', pending: 'bg-sand text-ink' };
const actions = [
  [Package, 'View your inventory'],
  [MapPin, 'Find a recycler'],
  [Recycle, 'Update recycling status'],
];
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';

export default function Dashboard() {
  return (
    <div className="mx-auto max-w-6xl p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-full bg-white py-2 pl-6 pr-2">
        <span className="text-2xl font-bold">PunarMulya</span>
        <nav className="order-last flex w-full gap-6 overflow-x-auto pb-1 md:order-none md:w-auto md:pb-0">
          {pages.map((p, i) => (
            <button key={p} disabled={i > 0} aria-current={i === 0 ? 'page' : undefined}
              className={i === 0 ? 'font-bold text-forest' : 'text-muted'}>
              {p}
            </button>
          ))}
        </nav>
        <span aria-label="Profile" className="grid size-10 place-items-center rounded-full bg-ink text-white">{user.name[0]}</span>
      </header>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-6">
        <h1 className="text-4xl">Hi, {user.name}</h1>
        <button className={`flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-lg text-white hover:bg-ink ${focus}`}>
          <Camera size={20} /> Scan a device
        </button>
      </div>

      <main className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr_1fr]">
        <section>
          <p className="text-7xl tracking-tight">{rupees(summary.total_material_value)}</p>
          <p className="mt-1 text-muted">Estimated material value. An approximation, not a selling price.</p>
          <dl className="mt-6 grid grid-cols-3 rounded-3xl bg-mustard p-5">
            {[['Devices', summary.total_devices], ['Scans', summary.total_scans], ['Handovers', summary.total_recycling_records]].map(([label, n]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt>{label}</dt>
                <dd className="text-4xl font-medium">{n}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">Recent scans</h2>
          {scans.length === 0 && <p className="text-muted">No scans yet. Scan a device to see it here.</p>}
          <ul className="space-y-3">
            {scans.map((s) => (
              <li key={s.id} className="rounded-3xl bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl font-medium">{s.device}</h3>
                  <span className={`rounded-full px-3 py-0.5 text-sm capitalize ${tags[s.status]}`}>{s.status}</span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-3 border-t border-ink/10 pt-3">
                  <p className="text-muted">{s.parts}<br />{s.date}</p>
                  <p className="text-2xl">{s.value === null ? 'Not estimated' : rupees(s.value)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">Quick actions</h2>
          <ul className="divide-y divide-ink/10">
            {actions.map(([Icon, label]) => (
              <li key={label}>
                <button className={`flex w-full items-center gap-3 py-4 text-left text-lg hover:text-forest ${focus}`}>
                  <Icon size={18} /> <span className="flex-1">{label}</span> <ChevronRight size={18} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
