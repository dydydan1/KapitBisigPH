import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { EmptyState } from '../components/EmptyState';
import { Form } from '../components/Form';
import { FormField, SelectField, TextAreaField } from '../components/FormField';
import { useApiResource } from '../hooks/useApiResource';
import { useCategories } from '../hooks/useListings';
import { getJson } from '../services/apiClient';
import type { ApiCategory, DataResponse, ListingKind, MemberListing, Membership } from '../types/api';
import { OFFER_TYPES } from '../types/listings';

export function ListingFormPage({ kind }: { kind: ListingKind }) {
  const { listingId } = useParams();
  return listingId ? <EditListing kind={kind} id={listingId} /> : <ListingForm kind={kind} />;
}

function EditListing({ kind, id }: { kind: ListingKind; id: string }) {
  const listing = useApiResource(
    (signal) => getJson<DataResponse<MemberListing>>(`/my/${kind}/${encodeURIComponent(id)}`, signal),
    `${kind}:${id}`
  );
  return (
    <AsyncContent state={listing.state} onRetry={listing.reload} loadingLabel="Loading">
      {({ data }) =>
        data.withdrawn ? (
          <EmptyState title="This was withdrawn" message="A withdrawn listing cannot be edited." />
        ) : (
          <ListingForm kind={kind} existing={data} />
        )
      }
    </AsyncContent>
  );
}

const startValues = (existing: MemberListing | undefined, memberships: Membership[]) => ({
  communityId: existing?.communityId ?? (memberships.length === 1 ? memberships[0]!.communityId : ''),
  categoryId: existing?.categoryId ?? '',
  title: existing?.title ?? '',
  description: existing?.description ?? '',
  details: existing?.details ?? '',
  quantity: existing?.quantity ?? '',
  offerType: existing?.offerType ?? '',
  availability: existing?.availability ?? '',
  quantityLimit: existing?.quantityLimit ?? ''
});

function ListingForm({ kind, existing }: { kind: ListingKind; existing?: MemberListing }) {
  const { state } = useAuth();
  const memberships = state.phase === 'signedIn' ? state.session.memberships : [];
  const [values, setValues] = useState(() => startValues(existing, memberships));
  const change = (key: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));
  const categories = useCategories();
  const send = useSend();
  const navigate = useNavigate();
  const noun = kind === 'requests' ? 'request' : 'offer';

  if (memberships.length === 0) {
    return <EmptyState title="No community yet" message="You need an active community membership to post." />;
  }

  return (
    <section className="max-w-xl space-y-4">
      <Link to={`/my/${kind}`} className="text-sm font-medium text-brand-700 underline">
        Back to my {kind}
      </Link>
      <h1 className="text-2xl font-bold text-brand-900">
        {existing ? 'Edit' : 'Create'} {noun}
      </h1>
      <p className="text-ink-muted">
        {existing
          ? 'Saving sends it back to a coordinator. It is hidden from public pages until approved again.'
          : 'A coordinator reviews it before anyone else can see it.'}{' '}
        Do not include phone numbers, addresses or other private details.
      </p>
      <AsyncContent<ApiCategory[]> state={categories.state} onRetry={categories.reload} loadingLabel="Loading categories">
        {(options) => (
          <Form
            submitLabel={existing ? 'Save and send for review' : 'Send for review'}
            onSubmit={async () => {
              await send(existing ? `/my/${kind}/${existing.id}` : `/my/${kind}`, values, existing ? 'PUT' : 'POST');
              navigate(`/my/${kind}`);
            }}
          >
            {existing ? null : (
              <SelectField
                label="Community"
                required
                value={values.communityId}
                onChange={change('communityId')}
                options={memberships.map((m) => ({ id: m.communityId, label: m.communityName }))}
              />
            )}
            <SelectField
              label="Category"
              required
              value={values.categoryId}
              onChange={change('categoryId')}
              options={options}
            />
            {kind === 'offers' ? (
              <SelectField
                label="Type of offer"
                required
                value={values.offerType}
                onChange={change('offerType')}
                options={OFFER_TYPES}
              />
            ) : null}
            <FormField label="Title" required maxLength={120} value={values.title} onChange={change('title')} />
            <TextAreaField
              label="Description"
              required
              maxLength={1000}
              value={values.description}
              onChange={change('description')}
            />
            {kind === 'requests' ? (
              <FormField label="Quantity (optional)" maxLength={80} value={values.quantity} onChange={change('quantity')} />
            ) : (
              <>
                <FormField
                  label="Availability"
                  required
                  maxLength={120}
                  value={values.availability}
                  onChange={change('availability')}
                />
                <FormField
                  label="Limit (optional)"
                  maxLength={80}
                  value={values.quantityLimit}
                  onChange={change('quantityLimit')}
                />
              </>
            )}
            <TextAreaField label="More details (optional)" maxLength={500} value={values.details} onChange={change('details')} />
          </Form>
        )}
      </AsyncContent>
    </section>
  );
}
