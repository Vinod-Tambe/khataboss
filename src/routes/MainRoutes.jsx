import { useEffect, useState } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { nestedRoutesProps } from '../utils/moduleRouteUtils';
import SubscriptionExpiryLoginModal from '../components/common/SubscriptionExpiryLoginModal';
import LocalTenantSetupModal from '../components/common/LocalTenantSetupModal';
import IdleSessionGuard from '../components/common/IdleSessionGuard';
import { useDispatch, useSelector } from 'react-redux';
import { setUser } from '../store/slices/authSlice';
import { isOwner } from '../utils/permissions';
import { needsLocalTenantSetup } from '../utils/localTenantSetup';
import {
  clearSubscriptionExpiryLoginNotice,
  readSubscriptionExpiryLoginNotice,
} from '../utils/subscriptionExpiry';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import HomeRoutes from '../pages/home/HomeRoutes';
import FirmRoutes from '../pages/firm/FirmRoutes';
import UserRoutes from '../pages/user/UserRoutes';
import StaffRoutes from '../pages/staff/StaffRoutes';
import AccountRoutes from '../pages/account/AccountRoutes';
import Footer from '../layouts/Footer';
import DayBookRoutes from '../pages/daybook/DayBookRoutes';
import BookRoutes from '../pages/book/BookRoutes';
import LedgerRoutes from '../pages/ledger/LedgerRoutes';
import TrialBalanceRoutes from '../pages/trial-balance/TrialBalanceRoutes';
import BalanceSheetRoutes from '../pages/balance-sheet/BalanceSheetRoutes';
import ProfitLossRoutes from '../pages/profit-loss/ProfitLossRoutes';
import LogsRoutes from '../pages/logs/LogsRoutes';
import RateRoutes from '../pages/rate/RateRoutes';
import PurityPage from '../components/purity/PurityPage';
import SmsPage from '../components/sms/SmsPage';
import MoneyLenderRoutes from '../pages/money-lender/MoneyLenderRoutes';
import FinanceRoutes from '../pages/finance/FinanceRoutes';
import LoanRoutes from '../pages/loan/LoanRoutes';
import StockRoutes from '../pages/stock/StockRoutes';
import StockDetailsPage from '../components/stock/StockDetailsPage';
import BackupRoutes from '../pages/backup/BackupRoutes';
import OwnerProfile from '../components/owner/OwnerProfile';
import UpdatePassword from '../components/owner/UpdatePassword';
import KycIntegrationPage from '../components/settings/KycIntegrationPage';
import FormCustomizationPage from '../components/settings/FormCustomizationPage';
import AgreementCustomizationPage from '../components/settings/AgreementCustomizationPage';
import SoftwareSettingsPage from '../components/settings/SoftwareSettingsPage';
import PermissionRoute from './PermissionRoute';
import OwnerOnlyRoute from './OwnerOnlyRoute';
import SupportRoutes from '../pages/support/SupportRoutes';
import { KeyboardShortcutsProvider } from '../context/KeyboardShortcutsContext';
import AppKeyboardShortcutsHost from '../components/common/AppKeyboardShortcutsHost';

const MainRoutes = () => {
  const location = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [loginExpiryNotice, setLoginExpiryNotice] = useState(null);
  const showLocalSetup = Boolean(user) && isOwner(user) && needsLocalTenantSetup(user);

  useEffect(() => {
    const notice = readSubscriptionExpiryLoginNotice();
    if (notice?.message) {
      setLoginExpiryNotice(notice);
    }
  }, []);

  useEffect(() => {
    const main = document.querySelector('.content-area');
    if (main) main.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const handleExpiryModalContinue = () => {
    clearSubscriptionExpiryLoginNotice();
    setLoginExpiryNotice(null);
  };

  return (
    <KeyboardShortcutsProvider>
      <AppKeyboardShortcutsHost />
    <div className="layout-wrapper">
      <SubscriptionExpiryLoginModal
        show={Boolean(loginExpiryNotice?.message)}
        message={loginExpiryNotice?.message || ''}
        isUrgent={Boolean(loginExpiryNotice?.isUrgent)}
        onContinue={handleExpiryModalContinue}
      />
      <LocalTenantSetupModal
        show={showLocalSetup}
        onComplete={(updatedUser) => dispatch(setUser(updatedUser))}
      />
      <IdleSessionGuard />
      <Header />
      <div className="main-content">
        <Sidebar />
        <main className="content-area mt-0 mt-md-3 d-flex flex-column" style={{ minHeight: 'calc(100vh - 56px)' }}>
          <div className="container-fluid flex-grow-1 pb-3 pb-md-4 module-container">
            <Routes {...nestedRoutesProps(location)}>
              <Route
                path="/firm/*"
                element={
                  <PermissionRoute anyOf={["firm.view", "firm.create", "firm.edit"]}>
                    <FirmRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/user/*"
                element={
                  <PermissionRoute anyOf={["user.view", "user.create", "user.edit", "loan.auction"]}>
                    <UserRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/staff/*"
                element={
                  <PermissionRoute anyOf={["staff.view", "staff.create", "staff.edit"]}>
                    <StaffRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/account/*"
                element={
                  <PermissionRoute anyOf={["account.view", "account.create", "account.edit", "expense.view", "expense.create", "account.transfer"]}>
                    <AccountRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/finance/*"
                element={
                  <PermissionRoute permission="finance.view">
                    <FinanceRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/loan/*"
                element={
                  <PermissionRoute anyOf={["loan.view", "loan.release", "loan.auction", "loan.transfer"]}>
                    <LoanRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/stock/details/:uuid"
                element={
                  <PermissionRoute anyOf={["stock.view", "loan.view"]}>
                    <StockDetailsPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/stock/*"
                element={
                  <PermissionRoute anyOf={["stock.view", "loan.view"]}>
                    <StockRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/daybook"
                element={
                  <PermissionRoute permission="reports.daybook">
                    <DayBookRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/book"
                element={
                  <PermissionRoute permission="account.view">
                    <BookRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/ledger/*"
                element={
                  <PermissionRoute permission="loan.view">
                    <LedgerRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/trial-balance"
                element={
                  <PermissionRoute permission="reports.trialBalance">
                    <TrialBalanceRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/balance-sheet"
                element={
                  <PermissionRoute permission="reports.balanceSheet">
                    <BalanceSheetRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/profit-loss"
                element={
                  <PermissionRoute permission="reports.profitLoss">
                    <ProfitLossRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/logs"
                element={
                  <PermissionRoute permission="reports.logs">
                    <LogsRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/rate"
                element={
                  <PermissionRoute permission="settings.manage">
                    <RateRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/purity"
                element={
                  <PermissionRoute permission="settings.manage">
                    <PurityPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/sms"
                element={
                  <PermissionRoute
                    anyOf={[
                      "sms.view",
                      "sms.manage",
                      "sms.whatsappView",
                      "sms.whatsappManage",
                      "sms.textView",
                      "sms.textManage",
                      "sms.emailView",
                      "sms.emailManage",
                    ]}
                  >
                    <SmsPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/backup"
                element={
                  <PermissionRoute anyOf={["backup.view", "backup.manage"]}>
                    <BackupRoutes />
                  </PermissionRoute>
                }
              />
              <Route
                path="/money-lender/*"
                element={
                  <PermissionRoute anyOf={["moneyLender.view", "moneyLender.create", "moneyLender.edit"]}>
                    <MoneyLenderRoutes />
                  </PermissionRoute>
                }
              />
              <Route path="/profile" element={<OwnerProfile />} />
              <Route
                path="/support/*"
                element={
                  <OwnerOnlyRoute>
                    <SupportRoutes />
                  </OwnerOnlyRoute>
                }
              />
              <Route
                path="/settings/kyc-integration"
                element={
                  <PermissionRoute anyOf={["kyc.view", "kyc.manage"]}>
                    <KycIntegrationPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/settings/form-customization"
                element={
                  <PermissionRoute anyOf={["formBuilder.view", "formBuilder.edit"]}>
                    <FormCustomizationPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/settings/agreement-customization"
                element={
                  <PermissionRoute
                    anyOf={["agreementBuilder.view", "agreementBuilder.edit"]}
                  >
                    <AgreementCustomizationPage />
                  </PermissionRoute>
                }
              />
              <Route path="/settings/update-password" element={<UpdatePassword />} />
              <Route path="/settings/software" element={<SoftwareSettingsPage />} />
              <Route path="/home/*" element={<HomeRoutes />} />
              <Route path="*" element={<Navigate to="/home" replace />} />

            </Routes>
          </div>
          <div className="mt-auto w-100">
            <Footer />
          </div>
        </main>
      </div>
    </div>
    </KeyboardShortcutsProvider>
  );
};

export default MainRoutes;
