// The development data still holds invented listings, so say so next to the real ones.
export function SampleDataNotice() {
  return (
    <p
      role="note"
      className="rounded-md border border-accent-700/30 bg-accent-100 px-3 py-2 text-sm text-accent-700"
    >
      This is a preview. It includes sample listings, which are not real people or requests.
    </p>
  );
}
