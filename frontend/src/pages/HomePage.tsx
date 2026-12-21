import { Link } from 'react-router-dom';
import { ButtonLink } from '../components/ButtonLink';
import { CATEGORIES, OFFER_TYPES } from '../types/listings';

// Plan section 6, "Core User Journeys", in plain words.
const HOW_IT_WORKS = [
  {
    title: 'Ask or offer',
    text: 'Neighbors post what they need, or what they can give: goods, skills, services, or time.'
  },
  {
    title: 'Find a good fit',
    text: 'Helpers look through requests by category and community. Requesters look through offers.'
  },
  {
    title: 'Agree and coordinate',
    text: 'The requester chooses a helper, and both sides arrange the help safely.'
  },
  {
    title: 'Confirm it is done',
    text: 'The handover is confirmed and the request is closed, with its status recorded.'
  }
] as const;

// Plan sections 3, 8 and 13: pilot, coordinators, privacy, non-emergency scope.
const COMMUNITY_POINTS = [
  {
    title: 'Starts small',
    text: 'Kapit-Bisig PH begins as a pilot in one barangay, so it can grow carefully.'
  },
  {
    title: 'Coordinators help',
    text: 'Trusted community coordinators review activity and help keep the space safe.'
  },
  {
    title: 'Privacy first',
    text: 'Locations are shown by barangay only. Exact home addresses are never shown publicly.'
  },
  {
    title: 'Not for emergencies',
    text: 'This is for everyday community help. In an emergency, contact official emergency services.'
  }
] as const;

// Button-shaped link for the dark closing band, where the standard buttons would clash.
const lightLinkClasses =
  'inline-flex min-h-[44px] items-center justify-center rounded-md bg-white px-5 py-2 font-semibold text-brand-900 hover:bg-brand-50';

export function HomePage() {
  return (
    <div className="space-y-12">
      <section className="space-y-5">
        <h1 className="max-w-3xl text-3xl font-bold leading-tight text-brand-900 sm:text-4xl">
          Neighbors helping neighbors, kapit-bisig.
        </h1>
        <p className="max-w-prose text-lg text-ink">
          Kapit-bisig means linking arms. Kapit-Bisig PH is a place to ask for help, offer help, and
          see assistance through to the end in your community.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink to="/requests">Browse requests for help</ButtonLink>
          <ButtonLink to="/offers" variant="secondary">
            See offers of help
          </ButtonLink>
        </div>
        <p className="max-w-prose text-sm text-ink-muted">
          This is an early preview. You can browse sample listings now. Accounts and posting are not
          available yet.
        </p>
      </section>

      <section aria-labelledby="how-it-works" className="space-y-4">
        <h2 id="how-it-works" className="text-2xl font-bold text-brand-900">
          How it works
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2">
          {HOW_IT_WORKS.map((step, index) => (
            <li key={step.title} className="flex gap-3 rounded-lg border border-brand-100 bg-surface p-4">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-900"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="font-semibold text-brand-900">{step.title}</h3>
                <p className="text-ink-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="kinds-of-help" className="space-y-4">
        <h2 id="kinds-of-help" className="text-2xl font-bold text-brand-900">
          Kinds of help
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-brand-100 bg-surface p-4">
            <h3 className="mb-2 font-semibold text-brand-900">What people ask for</h3>
            <ul className="list-disc space-y-1 pl-5 text-ink-muted">
              {CATEGORIES.map((category) => (
                <li key={category.id}>{category.label}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-brand-100 bg-surface p-4">
            <h3 className="mb-2 font-semibold text-brand-900">What people can offer</h3>
            <ul className="list-disc space-y-1 pl-5 text-ink-muted">
              {OFFER_TYPES.map((type) => (
                <li key={type.id}>{type.label}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="community" className="space-y-4">
        <h2 id="community" className="text-2xl font-bold text-brand-900">
          Taking part in your community
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {COMMUNITY_POINTS.map((point) => (
            <li key={point.title} className="rounded-lg border border-brand-100 bg-surface p-4">
              <h3 className="font-semibold text-brand-900">{point.title}</h3>
              <p className="text-ink-muted">{point.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg bg-brand-900 p-6 text-white">
        <h2 className="text-2xl font-bold">Take a look around</h2>
        <p className="mt-1 max-w-prose text-brand-100">
          See how requests and offers will look. All listings in this preview are samples.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link to="/requests" className={lightLinkClasses}>
            Browse requests
          </Link>
          <Link to="/offers" className={lightLinkClasses}>
            See offers
          </Link>
        </div>
      </section>
    </div>
  );
}
