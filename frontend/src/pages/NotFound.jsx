import { LayoutDashboard } from 'lucide-react';
import { Button, PageHeader } from '../components/ui';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" description="The address may be mistyped, or the page has moved." />
      <Button to="/" className="mt-10" icon={LayoutDashboard}>
        Back to dashboard
      </Button>
    </>
  );
}
