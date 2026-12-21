// Shown on every page that displays mock data, so nobody mistakes it for real listings.
export function SampleDataNotice() {
  return (
    <p
      role="note"
      className="rounded-md border border-accent-700/30 bg-accent-100 px-3 py-2 text-sm text-accent-700"
    >
      These are sample listings for a preview. They are not real people or real requests.
    </p>
  );
}
