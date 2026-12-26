import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { ButtonLink } from '../components/ButtonLink';
import { Form } from '../components/Form';
import { SelectField } from '../components/FormField';
import { useApiResource } from '../hooks/useApiResource';
import { ApiError, getJson } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import type { DataResponse, Match, RequestListing } from '../types/api';

export const refusalReason = (failure: ApiError) =>
  failure.code === 'unavailable'
    ? 'This request cannot take offers. It is either a sample with no real person behind it, or it is no longer open.'
    : failure.status === 404
      ? 'This request is not open to you. You can only offer help on requests in your own community.'
      : describeFormError(failure);

export function HelpPage() {
  const { requestId = '' } = useParams();
  const id = encodeURIComponent(requestId);
  const [offerId, setOfferId] = useState('');
  const send = useSend();
  const navigate = useNavigate();
  const data = useApiResource(async (signal) => {
    try {
      const [request, offers] = await Promise.all([
        getJson<DataResponse<RequestListing>>(`/requests/${id}`, signal),
        getJson<DataResponse<{ id: string; title: string }[]>>(`/matches/eligible/${id}`, signal)
      ]);
      return { request: request.data, offers: offers.data, refused: undefined };
    } catch (failure) {
      // A refusal has a reason the person can act on. Trying again would not change it.
      if (failure instanceof ApiError && [403, 404, 409].includes(failure.status)) {
        return { request: undefined, offers: [], refused: refusalReason(failure) };
      }
      throw failure;
    }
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
        {({ request, offers, refused }) =>
          !request ? (
            <p role="alert">{refused}</p>
          ) : offers.length === 0 ? (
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
