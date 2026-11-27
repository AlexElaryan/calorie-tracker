import { useState } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import AppLayout from "./layouts/AppLayout";
import Home from "./pages/Home";
import AdminDashboard from "./pages/AdminDashboard";
import AdminReports from "./pages/AdminReports";
import { mockAdminEntries } from "./data/mockAdminEntries";
import { theme } from "./theme/theme";
import type { AppPage } from "./types/navigation";
import type { FoodEntry } from "./types/foodEntry";

function App() {
  const [activePage, setActivePage] = useState<AppPage>("dashboard");
  const [adminEntries, setAdminEntries] = useState<FoodEntry[]>(mockAdminEntries);

  const page =
    activePage === "dashboard" ? (
      <Home />
    ) : activePage === "admin" ? (
      <AdminDashboard
        entries={adminEntries}
        onEntriesChange={setAdminEntries}
      />
    ) : (
      <AdminReports entries={adminEntries} />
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
