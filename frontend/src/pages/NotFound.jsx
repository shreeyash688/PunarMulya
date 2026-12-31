import { Button, PageHeader } from '../components/ui';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" description="The address may be mistyped, or the page has moved." />
      <Button to="/" variant="link" className="mt-10">
        Back to dashboard
      </Button>
    </>
  );
}
