import { Link } from 'react-router-dom';
import { USE_MOCK } from '../lib/config';
import { SampleBadge, useDocumentTitle } from './ui';

/** Centred card used by login, register and profile setup. */
export default function AuthShell({ title, description, children, footer }) {
  useDocumentTitle(title);
  return (
    <div className="pm-container flex min-h-screen flex-col py-6 sm:py-10">
      <Link to="/" className="mx-auto inline-flex min-h-11 items-center text-2xl font-bold tracking-tight">
        PunarMulya
      </Link>

      <main id="main" className="mx-auto mt-10 w-full max-w-md flex-1 sm:mt-12">
        <div className="rounded-[2rem] border border-ink/8 bg-white p-6 sm:p-8">
          {USE_MOCK && (
            <div className="mb-5">
              <SampleBadge>Sample mode</SampleBadge>
              <p className="mt-2 text-sm text-muted">
                Sign-in is simulated. Any email and password will work, and nothing leaves this browser.
              </p>
            </div>
          )}
          <h1 className="text-[2rem] leading-[1.1] tracking-[-0.02em]">{title}</h1>
          {description && <p className="mt-3 text-muted">{description}</p>}
          <div className="mt-8">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-ink/80">{footer}</div>}
      </main>
    </div>
  );
}
