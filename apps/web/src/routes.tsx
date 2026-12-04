import { Navigate, type RouteObject } from "react-router";

import { DevicesPage } from "./pages/DevicesPage";
import { FacilityPage } from "./pages/FacilityPage";
import { Layout } from "./pages/Layout";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { SignupPage } from "./pages/SignupPage";
import { TeamPage } from "./pages/TeamPage";

export const routes: RouteObject[] = [
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/facility" replace /> },
      { path: "/facility", element: <FacilityPage /> },
      { path: "/team", element: <TeamPage /> },
      { path: "/devices", element: <DevicesPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
];
