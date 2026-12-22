import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { ButtonLink } from '../components/ButtonLink';
import { Form } from '../components/Form';
import { SelectField } from '../components/FormField';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import type { DataResponse, Match, RequestListing } from '../types/api';

export function HelpPage() {
  const { requestId = '' } = useParams();
  const id = encodeURIComponent(requestId);
  const [offerId, setOfferId] = useState('');
  const send = useSend();
  const navigate = useNavigate();
  const data = useApiResource(async (signal) => {
    const [request, offers] = await Promise.all([
      getJson<DataResponse<RequestListing>>(`/requests/${id}`, signal),
      getJson<DataResponse<{ id: string; title: string }[]>>(`/matches/eligible/${id}`, signal)
    ]);
    return { request: request.data, offers: offers.data };
  }, id);

  return (
    <section className="max-w-xl space-y-4">
      <Link to={`/requests/${id}`} className="text-sm font-medium text-brand-700 underline">
        Back to the request
      </Link>
      <h1 className="text-2xl font-bold text-brand-900">Offer to help</h1>
      <p className="text-ink-muted">
        You can offer help on a request in your own community, if it is still open and is not yours.
      </p>
      <AsyncContent state={data.state} onRetry={data.reload} loadingLabel="Loading">
        {({ request, offers }) =>
          offers.length === 0 ? (
            <>
              <p>You need an approved offer in this community first.</p>
              <ButtonLink to="/my/offers/new">Create an offer</ButtonLink>
            </>
          ) : (
            <Form
              submitLabel="Send offer"
              onSubmit={async () => {
                const sent = await send<DataResponse<Match>>('/matches', { requestId: request.id, offerId });
                navigate(`/matches/${sent.data.id}`);
              }}
            >
              <p className="break-words font-medium">{request.title}</p>
              <SelectField
                label="Which of your approved offers?"
                required
                value={offerId}
                onChange={(event) => setOfferId(event.target.value)}
                options={offers.map((offer) => ({ id: offer.id, label: offer.title }))}
              />
            </Form>
          )
        }
      </AsyncContent>
    </section>
  );
}
