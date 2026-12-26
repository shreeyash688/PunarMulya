import { Link } from 'react-router-dom';
import { USE_MOCK } from '../lib/config';
import { SampleBadge } from './ui';

/** Centred card used by login, register and profile setup. */
export default function AuthShell({ title, description, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col px-4 py-6 sm:py-10">
      <Link to="/" className="mx-auto text-2xl font-bold tracking-tight">
        PunarMulya
      </Link>

      <main id="main" className="mx-auto mt-8 w-full max-w-md flex-1 sm:mt-12">
        <div className="rounded-[2rem] bg-white p-6 sm:p-8">
          {USE_MOCK && (
            <div className="mb-5">
              <SampleBadge>Sample mode</SampleBadge>
              <p className="mt-2 text-sm text-muted">
                Sign-in is simulated. Any email and password will work, and nothing leaves this browser.
              </p>
            </div>
          )}
          <h1 className="text-3xl">{title}</h1>
          {description && <p className="mt-2 text-muted">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center">{footer}</div>}
      </main>
    </div>
  );
}
