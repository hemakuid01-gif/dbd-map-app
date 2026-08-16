import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import MapView from "./pages/MapView";
import AdminDashboard from "./pages/AdminDashboard";
import ReportCasePage from "./pages/ReportCasePage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AccountApprovalsPage from "./pages/AccountApprovalsPage";
import AdminActivityHistoryPage from "./pages/AdminActivityHistoryPage";
import AdminAccountSettingsPage from "./pages/AdminAccountSettingsPage";
import FacilityPortalPage from "./pages/FacilityPortalPage";
import FacilityStaffPage from "./pages/FacilityStaffPage";
import LoginPage from "./pages/LoginPage";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/map" component={MapView} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/report" component={ReportCasePage} />
      <Route path="/admin/users" component={AdminUsersPage} />
      <Route path="/admin/approvals" component={AccountApprovalsPage} />
      <Route path="/admin/activity" component={AdminActivityHistoryPage} />
      <Route path="/admin/account" component={AdminAccountSettingsPage} />
      <Route path="/account" component={AdminAccountSettingsPage} />
      <Route path="/facility" component={FacilityPortalPage} />
      <Route path="/facility/report" component={ReportCasePage} />
      <Route path="/facility/staff" component={FacilityStaffPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
