import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth } from '../auth/RequireAuth';
import { AppShell } from '../layouts/AppShell';
import { AccountPage } from '../pages/AccountPage';
import { CommunityPage } from '../pages/CommunityPage';
import { DashboardPage } from '../pages/DashboardPage';
import { HelpPage } from '../pages/HelpPage';
import { HomePage } from '../pages/HomePage';
import { InvitationsPage } from '../pages/InvitationsPage';
import { ListingFormPage } from '../pages/ListingFormPage';
import { MatchesPage } from '../pages/MatchesPage';
import { MatchPage } from '../pages/MatchPage';
import { ModerationPage } from '../pages/ModerationPage';
import { MembersPage } from '../pages/MembersPage';
import { MyListingsPage } from '../pages/MyListingsPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OfferDetailPage } from '../pages/OfferDetailPage';
import { OffersPage } from '../pages/OffersPage';
import { RequestDetailPage } from '../pages/RequestDetailPage';
import { RegisterPage } from '../pages/RegisterPage';
import { RequestsPage } from '../pages/RequestsPage';
import { ReviewPage } from '../pages/ReviewPage';
import { SignInPage } from '../pages/SignInPage';

// Feature routes are added here as pages are built.
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/:requestId" element={<RequestDetailPage />} />
        <Route path="offers" element={<OffersPage />} />
        <Route path="offers/:offerId" element={<OfferDetailPage />} />
        <Route path="sign-in" element={<SignInPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route element={<RequireAuth />}>
          <Route path="account" element={<AccountPage />} />
          <Route path="requests/:requestId/help" element={<HelpPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="matches" element={<MatchesPage />} />
          <Route path="matches/:matchId" element={<MatchPage />} />
          <Route path="my" element={<Navigate to="/my/requests" replace />} />
          {(['requests', 'offers'] as const).map((kind) => (
            <Route key={kind} path={`my/${kind}`}>
              <Route index element={<MyListingsPage key={kind} kind={kind} />} />
              <Route path="new" element={<ListingFormPage key={`new-${kind}`} kind={kind} />} />
              <Route path=":listingId/edit" element={<ListingFormPage key={`edit-${kind}`} kind={kind} />} />
            </Route>
          ))}
        </Route>
        <Route element={<RequireAuth role="coordinator" />}>
          <Route path="coordinator" element={<DashboardPage />} />
          <Route path="coordinator/members" element={<MembersPage />} />
          <Route path="coordinator/community" element={<CommunityPage />} />
          <Route path="invitations" element={<InvitationsPage />} />
          <Route path="moderation" element={<ModerationPage />} />
          <Route path="moderation/:communityId/:kind/:listingId" element={<ReviewPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
