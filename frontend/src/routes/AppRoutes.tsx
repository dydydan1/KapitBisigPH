import { Route, Routes } from 'react-router-dom';
import { RequireAuth } from '../auth/RequireAuth';
import { AppShell } from '../layouts/AppShell';
import { AccountPage } from '../pages/AccountPage';
import { HomePage } from '../pages/HomePage';
import { InvitationsPage } from '../pages/InvitationsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OfferDetailPage } from '../pages/OfferDetailPage';
import { OffersPage } from '../pages/OffersPage';
import { RequestDetailPage } from '../pages/RequestDetailPage';
import { RegisterPage } from '../pages/RegisterPage';
import { RequestsPage } from '../pages/RequestsPage';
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
        </Route>
        <Route element={<RequireAuth role="coordinator" />}>
          <Route path="invitations" element={<InvitationsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
