import { useState, type ReactNode } from "react";
import { Box } from "@mui/material";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import type { AuthUser } from "../types/auth";
import type { AppPage } from "../types/navigation";

const drawerWidth = 256;

interface AppLayoutProps {
  children: ReactNode;
  activePage: AppPage;
  currentUser: AuthUser | null;
  isAdmin: boolean;
  onNavigate: (page: AppPage) => void;
}

export default function AppLayout({
  children,
  activePage,
  currentUser,
  isAdmin,
  onNavigate,
}: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box sx={{ minHeight: "100vh" }}>
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        activePage={activePage}
        isAdmin={isAdmin}
        userName={currentUser?.name ?? null}
        onNavigate={onNavigate}
        drawerWidth={drawerWidth}
      />
      <Box
        component="main"
        sx={{
          minHeight: "100vh",
          ml: { md: `${drawerWidth}px` },
          minWidth: 0,
        }}
      >
        <Header
          onMenuClick={() => setMobileOpen(true)}
          activePage={activePage}
          userName={currentUser?.name ?? null}
        />
        <Box
          sx={{
            width: "100%",
            maxWidth: 1440,
            mx: "auto",
            px: { xs: 2, sm: 3, lg: 5 },
            py: { xs: 3, sm: 4, lg: 5 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
