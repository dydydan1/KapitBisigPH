import { useParams } from 'react-router-dom';
import { useOffer } from '../hooks/useListings';
import { OfferDetailView } from './OfferDetailView';

export function OfferDetailPage() {
  const { offerId = '' } = useParams();
  return <OfferDetailView state={useOffer(offerId).state} />;
}
