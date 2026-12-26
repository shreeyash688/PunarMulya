import { PageHeader } from '../components/ui';

/** Temporary page for routes built in later phases. */
export default function Placeholder({ title, phase }) {
  return (
    <>
      <PageHeader title={title} />
      <p className="mt-8 text-muted">This page will be built in phase {phase}.</p>
    </>
  );
}
