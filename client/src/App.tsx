import { useState } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import AppLayout from "./layouts/AppLayout";
import Home from "./pages/Home";
import AdminDashboard from "./pages/AdminDashboard";
import AdminReports from "./pages/AdminReports";
import { theme } from "./theme/theme";
import type { AppPage } from "./types/navigation";

function App() {
  const [activePage, setActivePage] = useState<AppPage>("dashboard");

  const page =
    activePage === "dashboard" ? (
      <Home />
    ) : activePage === "admin" ? (
      <AdminDashboard />
    ) : (
      <AdminReports />
    );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppLayout activePage={activePage} onNavigate={setActivePage}>
        {page}
      </AppLayout>
    </ThemeProvider>
  );
}

export default App;
