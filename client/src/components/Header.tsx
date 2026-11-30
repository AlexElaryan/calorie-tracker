import {
  AppBar,
  Avatar,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import MenuRounded from "@mui/icons-material/MenuRounded";
import type { AppPage } from "../types/navigation";

interface HeaderProps {
  onMenuClick: () => void;
  activePage: AppPage;
  userName: string | null;
}

const todayLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
}).format(new Date());

export default function Header({
  onMenuClick,
  activePage,
  userName,
}: HeaderProps) {
  const isAdminView = activePage !== "dashboard";

  return (
    <AppBar
      position="sticky"
      color="transparent"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: "background.default",
        color: "text.primary",
      }}
    >
      <Toolbar
        disableGutters
        sx={{
          minHeight: "76px !important",
          px: { xs: 2, sm: 3, lg: 5 },
          justifyContent: "space-between",
        }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "center" }}
        >
          <IconButton
            aria-label="Open navigation menu"
            onClick={onMenuClick}
            sx={{ display: { xs: "inline-flex", md: "none" } }}
          >
            <MenuRounded />
          </IconButton>
          <Stack spacing={0.15}>
            <Typography
              variant="overline"
              sx={{
                display: { xs: "none", sm: "block" },
                color: "text.secondary",
                fontWeight: 700,
                letterSpacing: "0.12em",
                lineHeight: 1.4,
              }}
            >
              {isAdminView ? "ADMIN WORKSPACE" : "PERSONAL WELLNESS"}
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {todayLabel}
            </Typography>
          </Stack>
        </Stack>

        <Stack
          direction="row"
          spacing={{ xs: 1, sm: 2 }}
          sx={{ alignItems: "center" }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{
              display: { xs: "none", sm: "flex" },
              alignItems: "center",
              color: "text.secondary",
              border: 1,
              borderColor: "divider",
              borderRadius: 2,
              px: 1.5,
              py: 0.8,
            }}
          >
            <CalendarTodayOutlined sx={{ fontSize: 17 }} />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Today
            </Typography>
          </Stack>
          <Avatar
            aria-label={userName ?? "Account"}
            sx={{
              width: 38,
              height: 38,
              bgcolor: "primary.light",
              color: "primary.dark",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            {userName?.trim().charAt(0).toUpperCase() || "U"}
          </Avatar>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}