import { useParams } from 'react-router-dom';
import { useRequest } from '../hooks/useListings';
import { RequestDetailView } from './RequestDetailView';

export function RequestDetailPage() {
  const { requestId = '' } = useParams();
  return <RequestDetailView state={useRequest(requestId).state} />;
}
