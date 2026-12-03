
# KAPIT-BISIG PH

## Community Assistance & Volunteer Coordination Platform

### SYSTEM OVERVIEW & PRODUCT DEVELOPMENT PLAN

*Concept Draft  |  November 2026*

> PROJECT VISION  Make community assistance easier to discover, coordinate, track, and complete by connecting people who need help with neighbors, volunteers, donors, and trusted community coordinators.


Prepared as an initial product blueprint. Features, policies, and pilot location should be validated with actual community members before implementation.

# Document Guide

- 1. Executive Summary

- 2. System Overview

- 3. Problem Statement and Opportunity

- 4. Goals and Success Measures

- 5. Target Users and Roles

- 6. Core User Journeys

- 7. Functional Scope and Feature Priorities

- 8. MVP Scope and Out-of-Scope Items

- 9. Proposed System Architecture

- 10. Initial Data Model

- 11. Security, Privacy, and Trust

- 12. Non-Functional Requirements

- 13. Development Roadmap

- 14. Pilot and Launch Strategy

- 15. Risks and Mitigation

- 16. Open Decisions and Next Steps

# 1. Executive Summary

Kapit-Bisig PH is a proposed community assistance platform for the Philippines. It provides a structured way for people to publish requests for help, offer goods or services, volunteer their time, and coordinate assistance through a trackable workflow.

The platform is intended to address the fragmentation of community assistance that often happens across social media posts, group chats, and informal referrals. Rather than replacing existing community networks, Kapit-Bisig PH aims to organize them and make it easier to follow a request from submission through fulfillment.

> MVP PRINCIPLE  Prove one complete assistance journey first: a person posts a request, a suitable helper is found, both parties coordinate safely, the handover is confirmed, and the request is closed.


# 2. System Overview

| Item | Description |
| --- | --- |
| Working name | Kapit-Bisig PH |
| Product type | Responsive web application |
| Primary purpose | Connect community members who need assistance with donors, volunteers, and coordinators. |
| Initial audience | Residents and community groups in a selected pilot barangay or city. |
| Initial launch approach | Small, controlled pilot in one barangay before wider expansion. |
| Core transaction | Assistance request → offer/match → acceptance → handover → confirmation. |
| Initial platform model | Open registration with moderation and optional coordinator verification; final model to be validated. |
| Languages | Filipino and English (planned) |
| Business model | Community-benefit platform; no payment processing required for the MVP. |

## 2.1 Product Vision

A trusted digital space where neighbors can find practical ways to help one another, whether through essential goods, useful skills, time, or community coordination.

## 2.2 Product Positioning

Kapit-Bisig PH is not a crowdfunding platform, emergency dispatch service, or government service portal. It is a coordination layer for community-based, non-emergency assistance. Any emergency or life-threatening situation should be directed to official emergency channels.

# 3. Problem Statement and Opportunity

Community assistance can be difficult to coordinate when requests and offers are scattered across different social media pages, messaging apps, and local networks. People willing to help may not know where help is needed, while people requesting assistance may struggle to reach reliable helpers.

## 3.1 Problems to Validate

- Assistance requests are difficult to search, categorize, and track.

- Donations and volunteer offers may not reach the people or groups that need them.

- Requesters and helpers have limited visibility into whether an offer was accepted or fulfilled.

- Community organizers may lack a simple overview of pending needs and available support.

- Fraud, duplicate requests, privacy exposure, and unsafe meetups can reduce trust.

## 3.2 Discovery Questions

- Where do residents currently post or discover requests for help?

- Which types of assistance are most frequently needed in the pilot community?

- Who is trusted to validate requests or coordinate handovers?

- What information are residents comfortable sharing online?

- What barriers prevent donors and volunteers from following through?

# 4. Goals and Success Measures

## 4.1 Product Goals

- Make it easy to publish and discover community assistance requests.

- Help donors and volunteers find relevant opportunities based on category and area.

- Provide a clear status for every assistance request and accepted offer.

- Give authorized coordinators tools to review and moderate activity.

- Build trust through transparent status history, reporting, and privacy safeguards.

## 4.2 Pilot Metrics

| Metric | What it measures | Initial pilot target (provisional) |
| --- | --- | --- |
| Completed assistance transactions | Requests that reach confirmed completion | 10 completed transactions |
| Request-to-match rate | Share of eligible requests that receive at least one suitable offer | Establish baseline during pilot |
| Time to first offer | Time between publishing a request and receiving a relevant offer | Track median; set target after baseline |
| Completion rate | Accepted matches that are confirmed as completed | Establish baseline during pilot |
| Active helpers | Unique donors or volunteers who participate | Track weekly active helpers |
| Safety reports | Reports involving fraud, abuse, privacy, or unsafe conduct | Review every report promptly |

Targets are planning assumptions, not guaranteed outcomes. The pilot should establish realistic baselines and measure both successful assistance and safety issues.

# 5. Target Users and Roles

| Role | Main responsibilities | Key permissions |
| --- | --- | --- |
| Community Member | Request assistance; browse offers; respond to relevant listings. | Manage own profile and requests; submit offers or expressions of interest. |
| Donor / Volunteer | Offer goods, services, skills, or time. | Create and manage own offers; respond to requests; update own commitments. |
| Community Coordinator | Review requests and offers; help coordinate local assistance. | Moderate within assigned community; verify eligible records; manage local cases. |
| Platform Administrator | Maintain platform safety and operations. | Manage accounts, categories, reports, configuration, and audit records. |

A single account may act as both a requester and a helper. Roles should be permission-based and scoped to a community where appropriate. Coordinator privileges must be explicitly granted and auditable.

# 6. Core User Journeys

## 6.1 Request Assistance

1. Member registers, verifies their account, and selects or joins a community.

1. Member creates a request with category, description, quantity (if applicable), barangay-level location, urgency, and preferred contact method.

1. The system validates the submission and applies moderation rules.

1. The request becomes visible according to its review status and privacy settings.

1. Potential helpers discover the request and submit an offer or expression of interest.

1. Requester reviews the offer and accepts one or more helpers, depending on request type.

1. The parties coordinate a safe handover; status changes are recorded.

1. Requester or authorized coordinator confirms completion; the request is closed.

## 6.2 Offer Help

1. Helper creates an offer describing goods, skills, services, or available volunteer time.

1. Helper selects relevant categories, service area, availability, and any quantity limits.

1. The platform recommends matching requests using category, location, availability, and status.

1. Helper sends an offer to a request; requester reviews and accepts or declines.

1. The helper and requester coordinate fulfillment using privacy-safe communication.

1. The handover is confirmed and recorded.

## 6.3 Coordinator Review

1. Coordinator views pending requests and reports within their assigned community.

1. Coordinator checks completeness, duplicate indicators, and any required supporting information.

1. Coordinator approves, rejects, requests edits, or escalates a case.

1. All moderation decisions include a reason and are written to the audit log.

# 7. Functional Scope and Feature Priorities

| Module | MVP functionality | Priority |
| --- | --- | --- |
| Authentication | Registration, login, logout, password reset, email verification (where available). | Must have |
| User Profile | Display name, profile details, selected community, privacy controls. | Must have |
| Community Directory | Pilot community, barangay selection, coordinator assignment. | Must have |
| Assistance Requests | Create, view, edit, cancel, and track request status. | Must have |
| Assistance Offers | Offer goods, skills, services, or volunteer time. | Must have |
| Discovery and Filters | Filter by category, community, request status, and offer type. | Must have |
| Basic Matching | Rule-based recommendations using category, location, availability, and status. | Must have |
| Match Workflow | Submit offer, accept/decline, track fulfillment, confirm completion. | Must have |
| Notifications | In-app alerts for offers, decisions, and status changes. | Must have |
| Moderation | Review queue, approve/reject, user reports, suspension controls. | Must have |
| Coordinator Dashboard | Pending requests, active matches, completed cases, reports. | Should have |
| Private Messaging | In-platform conversation between matched participants. | Later |
| Skills Exchange Directory | Searchable directory of skills and recurring volunteer services. | Later |
| Advanced Analytics | Community trends, category demand, and reporting exports. | Later |
| AI Recommendations | Machine-learning-based matching after enough quality data exists. | Later |

# 8. MVP Scope and Out-of-Scope Items

## 8.1 Included in MVP

- One pilot community with defined coordinator coverage.

- Account registration and basic profile management.

- Assistance requests and assistance offers.

- Category and community-based discovery.

- Rule-based matching recommendations.

- Accept/decline and fulfillment status workflow.

- In-app notifications for important events.

- Coordinator moderation and user reporting.

- Basic administrative dashboard and audit logs.

## 8.2 Explicitly Out of Scope for MVP

- Cash donations, payment collection, wallet, or escrow.

- Emergency dispatch, medical triage, or guaranteed emergency response.

- Nationwide launch without local moderation capacity.

- AI-based matching before sufficient validated data exists.

- Public display of exact home addresses, phone numbers, or sensitive documents.

- Unverified public claims that a user, request, or donation is legitimate.

> SCOPE CONTROL  Do not add payments or complex real-time chat to the first release. First validate whether the request-to-fulfillment workflow works safely and reliably.


# 9. Proposed System Architecture

Recommended initial architecture: a modular monolith with a separate React frontend and Node.js/Express API. This keeps deployment and development manageable for a small team while preserving clear module boundaries.

| Layer | Proposed technology | Responsibility |
| --- | --- | --- |
| Frontend | React + TypeScript + Tailwind CSS | Responsive user interface, forms, dashboards, routing, client-side state. |
| API Backend | Node.js + Express + TypeScript | REST endpoints, authentication, authorization, validation, business rules. |
| Database | MySQL | Users, communities, requests, offers, matches, status history, reports, audit logs. |
| File Storage | Cloudinary or S3-compatible object storage | Store request images and approved attachments; do not store files directly in database rows. |
| Maps | Leaflet + OpenStreetMap (optional MVP) | Show community-level locations; avoid exposing exact residential coordinates. |
| Email | Transactional email provider | Verification, password reset, and selected account alerts. |
| Hosting | Vercel + Railway or equivalent | Frontend hosting, API hosting, managed database. |

## 9.1 Backend Module Boundaries

- auth: registration, login, password reset, session/token lifecycle.

- users: profile management and account status.

- communities: community records, membership, and coordinator assignments.

- requests: assistance request lifecycle and validation.

- offers: goods, skills, services, and volunteer availability.

- matching: candidate matching and match creation.

- fulfillment: acceptance, handover scheduling, completion confirmation.

- notifications: in-app notification creation and read status.

- moderation: review queues, reports, and enforcement actions.

- audit: append-only record of important administrative and workflow events.

## 9.2 Architecture Principles

- Keep controllers thin; place business rules in services.

- Validate all incoming data on the server.

- Enforce authorization on every protected endpoint, not only in the frontend.

- Use database transactions for multi-step state changes.

- Use explicit status enums and valid transition rules.

- Version the API when a breaking change becomes necessary.

- Keep secrets in environment variables and never commit them to source control.

# 10. Initial Data Model

The following is a conceptual starting point, not a final ERD. Relationships and constraints should be reviewed before migrations are written.

| Entity / Table | Purpose | Important fields (illustrative) |
| --- | --- | --- |
| users | Account and authentication data. | id, email, password_hash, account_status, created_at |
| user_profiles | Public-safe profile details. | user_id, display_name, profile_photo, preferred_language |
| communities | Barangay or approved community group. | id, name, city, province, status |
| community_members | User membership and local role. | community_id, user_id, role, membership_status |
| assistance_requests | Requests for help. | id, requester_id, community_id, category_id, description, status, created_at |
| assistance_offers | Goods, services, skills, or time offered. | id, owner_id, community_id, offer_type, category_id, availability_status |
| categories | Controlled request and offer categories. | id, name, parent_category_id, active |
| assistance_matches | Link between a request and an offer/helper. | id, request_id, offer_id, match_status, created_at |
| fulfillment_records | Handover and completion evidence/status. | id, match_id, scheduled_at, completed_at, confirmation_status |
| notifications | In-app alerts. | id, user_id, type, reference_id, read_at |
| reports | Reports of abuse or suspicious activity. | id, reporter_id, target_type, target_id, reason, status |
| audit_logs | Important security and admin events. | id, actor_id, action, target_type, target_id, created_at |

## 10.1 Key Relationship Notes

- One user can create many requests and offers.

- A community can have many members and assigned coordinators.

- A request can receive multiple offers or match proposals.

- An offer can be associated with multiple requests only if the offer's remaining capacity and business rules allow it.

- A match should have a controlled lifecycle and a status history.

- A completed fulfillment should record who confirmed it and when.

# 11. Security, Privacy, and Trust

Because the platform may involve vulnerable people and sensitive circumstances, safety and privacy are core product requirements, not optional enhancements. The system should be designed with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173) and applicable guidance in mind. Obtain appropriate legal and privacy review before public launch.

## 11.1 Minimum Safeguards

- Collect only information necessary to coordinate assistance.

- Do not show exact home addresses or personal phone numbers on public listings.

- Use role-based access control and community-scoped coordinator permissions.

- Hash passwords using a modern password-hashing algorithm such as Argon2id or bcrypt with appropriate settings.

- Use secure transport (HTTPS), secure cookies or carefully managed tokens, and CSRF protections where applicable.

- Apply rate limits to login, registration, posting, reporting, and other abuse-prone endpoints.

- Validate and scan uploaded files; restrict file types and sizes.

- Keep moderation and administrative actions in audit logs.

- Provide report, block, appeal, and account deletion/request processes.

- Define retention periods for requests, messages, uploaded files, and audit records.

## 11.2 Trust Labels

| Label | Meaning |
| --- | --- |
| Email Verified | The account completed email verification; this does not prove identity or trustworthiness. |
| Coordinator Reviewed | A coordinator reviewed the specific request or offer under documented criteria. |
| Organization Verified | An organization completed a separate verification process. |
| Completion Confirmed | The parties or an authorized coordinator confirmed that the assistance was completed. |

> IMPORTANT  Never treat an uploaded photo, email verification, or a profile badge alone as proof that a person or request is genuine. Labels must explain exactly what was checked.


# 12. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Usability | Mobile-first, simple language, accessible forms, clear status labels, and low-bandwidth-friendly pages. |
| Accessibility | Keyboard navigation, sufficient contrast, descriptive labels, and screen-reader-friendly controls. |
| Performance | Paginated listings, indexed search fields, optimized images, and reasonable API response times. |
| Reliability | Database backups, health checks, error logging, and documented recovery procedures. |
| Scalability | Modular backend, stateless API where practical, and ability to add communities incrementally. |
| Maintainability | Consistent naming, linting, automated tests, migrations, API documentation, and code review. |
| Localization | Filipino and English content support; store timestamps consistently and display local time clearly. |

# 13. Development Roadmap

| Phase | Estimated timing | Deliverables |
| --- | --- | --- |
| 1. Discovery & validation | Week 1 | Interviews, pilot community selection, user stories, risks, acceptance criteria. |
| 2. UX & technical foundation | Week 2 | Wireframes, design system, repository, database setup, API skeleton, auth. |
| 3. Core request and offer flows | Weeks 3–4 | CRUD workflows, categories, filters, rule-based matching, match lifecycle. |
| 4. Moderation and notifications | Week 5 | Coordinator review queue, reports, in-app notifications, audit logs. |
| 5. Testing and hardening | Week 6 | Automated tests, authorization checks, security review, accessibility and mobile QA. |
| 6. Pilot deployment | Weeks 7–8 | Production deployment, coordinator onboarding, pilot, feedback and fixes. |

The schedule is an initial estimate for a focused solo developer. It may change based on the availability of pilot partners, feedback, integrations, and the level of security review required.

# 14. Pilot and Launch Strategy

## 14.1 Recommended Pilot

Start with one barangay or a clearly bounded community in Las Piñas City, subject to finding a willing community partner. Do not launch nationwide until moderation coverage, user support, and fulfillment processes have been tested.

## 14.2 Pilot Checklist

- Identify a community organization or coordinator willing to participate.

- Confirm the types of assistance that can safely be coordinated.

- Agree on request review criteria and escalation contacts.

- Prepare community guidelines, privacy notice, and terms of use.

- Onboard a small group of requesters, donors, and volunteers.

- Run test transactions using non-sensitive sample data before live use.

- Collect feedback after each completed or unsuccessful match.

- Review safety reports and unresolved requests at least weekly.

## 14.3 Expansion Criteria

- The pilot can consistently process requests without unclear ownership.

- Coordinators can review reports and resolve moderation issues.

- Users understand request and fulfillment statuses.

- Privacy incidents and unresolved safety issues are addressed.

- There is evidence of repeat participation and completed assistance.

# 15. Risks and Mitigation

| Risk | Potential impact | Mitigation |
| --- | --- | --- |
| Fraudulent requests or offers | Loss of trust or harm to users. | Moderation, reporting, transparent verification labels, and audit trails. |
| Privacy exposure | Harassment, scams, or physical safety risks. | Data minimization, barangay-level location, private contact flow, access controls. |
| No helper responds | Requests remain unresolved. | Set realistic expectations, show request age/status, coordinator escalation, close expired requests. |
| Volunteer no-shows | Failed handovers and frustration. | Commitment confirmation, reminders, cancellation reason, reliability history with appeal safeguards. |
| Coordinator overload | Slow review and unsafe backlog. | Pilot small, queue filters, clear service levels, multiple authorized coordinators. |
| Low adoption | Insufficient activity to create matches. | Partner with local groups, simple onboarding, focus on a specific community need. |
| Scope creep | Delayed launch and fragile system. | Protect MVP boundaries; prioritize validated user problems. |

# 16. Open Decisions and Next Steps

The following decisions should be made before detailed implementation:

1. Confirm the project name and branding.

1. Select the pilot barangay and identify a potential community partner.

1. Decide whether all users can register freely or need a community invitation.

1. Define which assistance categories are allowed in the first release.

1. Decide whether requests require coordinator approval before appearing publicly.

1. Define safe contact and handover procedures.

1. Approve the MVP status lifecycle and who can change each status.

1. Finalize the database ERD, API contract, and UI wireframes.

## 16.1 Suggested Immediate Work Sequence

1. Conduct 5–10 short discovery interviews with potential requesters, helpers, and organizers.

1. Write user stories and acceptance criteria for the request-to-fulfillment journey.

1. Create a clickable prototype for the main member and coordinator flows.

1. Review the prototype with 2–3 potential users and revise it.

1. Finalize the ERD and endpoint list before implementing database migrations.

1. Build the MVP in vertical slices, testing each complete workflow end to end.

> DEFINITION OF MVP SUCCESS  A real community member can safely publish a non-emergency assistance request; a suitable helper can respond; the requester can accept; both parties can coordinate; and completion or non-completion is recorded with an accountable status history.


# Appendix A – Example Assistance Categories

| Category | Examples | Notes |
| --- | --- | --- |
| Food and Essentials | Rice, groceries, hygiene kits | Set clear quantity and expiry/condition details. |
| Clothing and Household Items | Clothes, blankets, basic household goods | Require condition descriptions; avoid unsafe items. |
| Education | School supplies, tutoring, used learning devices | Protect minors' personal information. |
| Skills and Services | Tutoring, basic repairs, design help | Define scope, availability, and safety expectations. |
| Volunteer Time | Packing goods, community cleanup, errands | Use group coordination for higher-risk activities. |
| Disaster Recovery Support | Non-emergency cleanup supplies, clothing, food packs | Do not operate as emergency dispatch or rescue coordination. |

# Appendix B – Example Request Status Lifecycle

| Status | Meaning | Who can set it (proposed) |
| --- | --- | --- |
| Draft | Request is not yet submitted. | Requester |
| Pending Review | Submitted and awaiting moderation, if review is enabled. | System |
| Published | Visible to eligible community members. | System / Coordinator |
| Matched | At least one helper/offer has been accepted. | System after requester action |
| In Progress | Fulfillment is being coordinated or carried out. | Requester / accepted helper / Coordinator |
| Completed | Assistance handover or service is confirmed. | Requester / Coordinator, with evidence or confirmation rules |
| Cancelled | Request was withdrawn. | Requester / Coordinator |
| Rejected | Request was not approved, with reason. | Coordinator |

---

## Notes for AI Coding Assistants

- Treat this document as the initial product concept and scope reference, not as proof that every feature has already been implemented.
- Before changing code, inspect the current repository structure and existing implementation.
- Preserve the existing architecture, conventions, business logic, and design patterns unless a change is required and explained.
- Do not silently expand the MVP. Respect the out-of-scope list and flag unresolved product decisions instead of inventing answers.
- Do not invent database tables, API endpoints, environment variables, integrations, or current implementation status. Inspect the repository first.
- Prioritize safe, testable end-to-end workflows and the privacy, moderation, and trust requirements in this plan.
