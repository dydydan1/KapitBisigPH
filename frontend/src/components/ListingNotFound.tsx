import { ButtonLink } from './ButtonLink';
import { EmptyState } from './EmptyState';

interface ListingNotFoundProps {
  kind: 'request' | 'offer';
}

export function ListingNotFound({ kind }: ListingNotFoundProps) {
  const listPath = kind === 'request' ? '/requests' : '/offers';
  return (
    <EmptyState
      title={`This ${kind} was not found`}
      message={`It may have been removed, or the link may be wrong. Go back to the list to see every ${kind}.`}
      action={<ButtonLink to={listPath}>{`See all ${kind}s`}</ButtonLink>}
    />
  );
}
