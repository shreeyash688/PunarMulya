import { ButtonLink, PageHeader } from '../components/ui';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" description="The address may be mistyped, or the page has moved." />
      <ButtonLink to="/" className="mt-10">
        Back to dashboard
      </ButtonLink>
    </>
  );
}
