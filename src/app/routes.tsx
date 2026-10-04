import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { AddTransaction } from "./pages/AddTransaction";
import { Analytics } from "./pages/Analytics";
import { Survival } from "./pages/Survival";
import { Budget } from "./pages/Budget";
import { Notes } from "./pages/Notes";
import { SavingsVault } from "./pages/SavingsVault";
import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { RequireAuth } from "./components/RequireAuth";
import { Login } from "./pages/auth/Login";
import { Signup } from "./pages/auth/Signup";
import { VerifyEmail } from "./pages/auth/VerifyEmail";
import { ForgotPassword } from "./pages/auth/ForgotPassword";

export const router = createBrowserRouter([
  { path: "/login", Component: Login },
  { path: "/signup", Component: Signup },
  { path: "/verify-email", Component: VerifyEmail },
  { path: "/forgot-password", Component: ForgotPassword },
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
        ],
      },
      {
        path: "/admin",
        Component: AdminLayout,
        children: [
          { index: true, Component: AdminDashboard },
          { path: "users", Component: AdminUsers },
          { path: "transactions", Component: AdminDashboard },
          { path: "savings", Component: AdminDashboard },
          { path: "notes", Component: AdminDashboard },
          { path: "predictions", Component: AdminDashboard },
          { path: "analytics", Component: AdminDashboard },
          { path: "notifications", Component: AdminDashboard },
          { path: "security", Component: AdminDashboard },
          { path: "database", Component: AdminDashboard },
          { path: "exports", Component: AdminDashboard },
          { path: "logs", Component: AdminDashboard },
          { path: "settings", Component: AdminDashboard },
        ],
      },
    ],
  },
]);
