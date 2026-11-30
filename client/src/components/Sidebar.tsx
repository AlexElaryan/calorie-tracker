import type { ReactNode } from "react";
import {
  Avatar,
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import AssessmentOutlined from "@mui/icons-material/AssessmentOutlined";
import LocalDiningOutlined from "@mui/icons-material/LocalDiningOutlined";
import ManageAccountsOutlined from "@mui/icons-material/ManageAccountsOutlined";
import type { AppPage } from "../types/navigation";

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
  activePage: AppPage;
  isAdmin: boolean;
  userName: string | null;
  onNavigate: (page: AppPage) => void;
  drawerWidth: number;
}

const navigationItems = [
  { id: "dashboard", label: "Dashboard", icon: <DashboardOutlined /> },
  { id: "admin", label: "Admin dashboard", icon: <ManageAccountsOutlined /> },
  { id: "reports", label: "Reports", icon: <AssessmentOutlined /> },
] as const satisfies ReadonlyArray<{
  id: AppPage;
  label: string;
  icon: ReactNode;
}>;

export default function Sidebar({
  mobileOpen,
  onClose,
  activePage,
  isAdmin,
  userName,
  onNavigate,
  drawerWidth,
}: SidebarProps) {
  const visibleNavigationItems = isAdmin
    ? navigationItems
    : navigationItems.filter((item) => item.id === "dashboard");
  
  const content = (
    <Box
      component="nav"
      aria-label="Primary navigation"
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        px: 2.25,
        py: 3,
      }}
    >
      <Stack
        direction="row"
        spacing={1.25}
        sx={{ px: 0.75, alignItems: "center" }}
      >
        <Avatar
          variant="rounded"
          sx={{
            width: 40,
            height: 40,
            bgcolor: "primary.main",
            color: "primary.contrastText",
            borderRadius: 2.5,
          }}
        >
          <LocalDiningOutlined />
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1.1 }}>
            Nourish
          </Typography>
          <Typography variant="caption" color="text.secondary">
            CALORIE TRACKER
          </Typography>
        </Box>
      </Stack>

      <Typography
        variant="overline"
        sx={{
          mt: 5,
          mb: 1,
          px: 1.25,
          color: "text.secondary",
          fontWeight: 700,
          letterSpacing: "0.1em",
        }}
      >
        WORKSPACE
      </Typography>
      <List disablePadding>
        {visibleNavigationItems.map((item) => (
          <ListItemButton
            key={item.id}
            selected={activePage === item.id}
            onClick={() => {
              onNavigate(item.id);
              onClose();
            }}
            sx={{
              minHeight: 46,
              mb: 0.5,
              borderRadius: 2.5,
              px: 1.25,
              color: activePage === item.id ? "primary.dark" : "text.primary",
              "&.Mui-selected": {
                bgcolor: "primary.light",
              },
              "&.Mui-selected:hover": {
                bgcolor: "primary.light",
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText
              primary={item.label}
              slotProps={{
                primary: {
                  sx: {
                    fontSize: 14,
                    fontWeight: activePage === item.id ? 700 : 500,
                  },
                },
              }}
            />
          </ListItemButton>
        ))}
      </List>

      <Box sx={{ flexGrow: 1 }} />
      <Divider sx={{ mb: 2 }} />
      <Paper
        variant="outlined"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          p: 1.25,
          borderRadius: 3,
          borderColor: "divider",
        }}
      >
        <Avatar
          sx={{
            width: 38,
            height: 38,
            bgcolor: "secondary.light",
            color: "secondary.dark",
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {userName?.trim().charAt(0).toUpperCase() || "U"}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
            {userName ?? "Account"}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {isAdmin ? "Administrator" : "Personal account"}
          </Typography>
        </Box>
      </Paper>
    </Box>
  );

  return (
    <>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            borderRight: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          },
        }}
      >
        {content}
      </Drawer>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            borderRight: 1,
            borderColor: "divider",
          },
        }}
      >
        {content}
      </Drawer>
    </>
  );
}
