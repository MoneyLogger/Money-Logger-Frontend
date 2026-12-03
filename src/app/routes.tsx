import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { AddTransaction } from "./pages/AddTransaction";
import { Analytics } from "./pages/Analytics";
import { Survival } from "./pages/Survival";
import { Budget } from "./pages/Budget";
import { Notes } from "./pages/Notes";
import { SavingsVault } from "./pages/SavingsVault";
import { ActivityLog } from "./pages/ActivityLog";
import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { AdminCreateUser } from "./pages/admin/AdminCreateUser";
import { AdminTrash } from "./pages/admin/AdminTrash";
import { AdminEmails } from "./pages/admin/AdminEmails";
import { AdminEmailCompose } from "./pages/admin/AdminEmailCompose";
import { AdminEmailDetail } from "./pages/admin/AdminEmailDetail";
import { Unsubscribe } from "./pages/Unsubscribe";
import { Profile } from "./pages/Profile";
import { RequireAuth } from "./components/RequireAuth";
import { RequireAdmin } from "./components/RequireAdmin";
import { Login } from "./pages/auth/Login";
import { Landing } from "./pages/Landing";
import { Signup } from "./pages/auth/Signup";
import { VerifyEmail } from "./pages/auth/VerifyEmail";
import { ForgotPassword } from "./pages/auth/ForgotPassword";

export const router = createBrowserRouter([
  { path: "/welcome", Component: Landing },
  { path: "/login", Component: Login },
  { path: "/signup", Component: Signup },
  { path: "/verify-email", Component: VerifyEmail },
  { path: "/forgot-password", Component: ForgotPassword },
  { path: "/unsubscribe", Component: Unsubscribe },
  {
    Component: RequireAuth,
    children: [
      {
        path: "/",
        Component: Layout,
        children: [
          { index: true, Component: Dashboard },
          { path: "add", Component: AddTransaction },
          { path: "analytics", Component: Analytics },
          { path: "survival", Component: Survival },
          { path: "budget", Component: Budget },
          { path: "notes", Component: Notes },
          { path: "savings", Component: SavingsVault },
          { path: "activity", Component: ActivityLog },
          { path: "profile", Component: Profile },
        ],
      },
      {
        // Admin pages: superusers only
        Component: RequireAdmin,
        children: [
          {
            path: "/admin",
            Component: AdminLayout,
            children: [
              { index: true, Component: AdminDashboard },
              { path: "users", Component: AdminUsers },
              { path: "users/new", Component: AdminCreateUser },
              { path: "emails", Component: AdminEmails },
              { path: "emails/new", Component: AdminEmailCompose },
              { path: "emails/:id", Component: AdminEmailDetail },
              { path: "trash", Component: AdminTrash },
              // Old placeholder sections had no real screens; send them to the overview.
              { path: "*", element: <Navigate to="/admin" replace /> },
            ],
          },
        ],
      },
    ],
  },
]);
