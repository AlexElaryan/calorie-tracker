import { useEffect, useState } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import AppLayout from "./layouts/AppLayout";
import Home from "./pages/Home";
import AdminDashboard from "./pages/AdminDashboard";
import AdminReports from "./pages/AdminReports";
import { getCurrentUser } from "./api/auth";
import { theme } from "./theme/theme";
import type { AuthUser } from "./types/auth";
import type { AppPage } from "./types/navigation";

function App() {
  const [activePage, setActivePage] = useState<AppPage>("dashboard");
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void getCurrentUser()
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .catch((error: unknown) => {
        if (active) {
          setUserError(
            error instanceof Error && error.message.trim()
              ? error.message
              : "Unable to load your account. Please try again.",
          );
        }
      })
      .finally(() => {
        if (active) setUserLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function navigate(page: AppPage): void {
    if (page !== "dashboard" && currentUser?.role !== "admin") return;
    setActivePage(page);
  }

  const page =
    activePage === "dashboard" || currentUser?.role !== "admin" ? (
      <Home
        currentUser={currentUser}
        userLoading={userLoading}
        userError={userError}
      />
    ) : activePage === "admin" ? (
      <AdminDashboard />
    ) : (
      <AdminReports />
    );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppLayout
        activePage={activePage}
        currentUser={currentUser}
        isAdmin={currentUser?.role === "admin"}
        onNavigate={navigate}
      >
        {page}
      </AppLayout>
    </ThemeProvider>
  );
}

export default App;
