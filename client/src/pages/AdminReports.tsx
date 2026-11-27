import type { ReactNode } from "react";
import {
  Box,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import { getAdminReportStats } from "../utils/adminStats";
import type { FoodEntry } from "../types/foodEntry";

interface AdminReportsProps {
  entries: FoodEntry[];
}

interface ReportCardProps {
  label: string;
  value: string;
  caption: string;
  icon: ReactNode;
}

function ReportCard({ label, value, caption, icon }: ReportCardProps) {
  return (
    <Paper
      variant="outlined"
      sx={{ p: 2.5, borderColor: "divider", borderRadius: 3.5 }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            display: "grid",
            flexShrink: 0,
            placeItems: "center",
            borderRadius: 2.5,
            bgcolor: "primary.light",
            color: "primary.dark",
          }}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="h5" sx={{ mt: 0.25, fontWeight: 700 }}>
            {value}
          </Typography>
        </Box>
      </Stack>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", mt: 1.5 }}
      >
        {caption}
      </Typography>
    </Paper>
  );
}

function formatCalories(calories: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(calories);
}

export default function AdminReports({ entries }: AdminReportsProps) {
  const stats = getAdminReportStats(entries);
  const changeText =
    stats.percentageChange === null
      ? "No entries in the previous 7 days"
      : `${stats.percentageChange > 0 ? "+" : ""}${stats.percentageChange.toFixed(0)}% vs previous 7 days`;
  const maximumCount = Math.max(
    1,
    ...stats.dailyActivity.map((day) => day.count),
  );

  return (
    <Stack spacing={{ xs: 3, sm: 3.5 }}>
      <Box>
        <Typography
          variant="overline"
          color="primary.main"
          sx={{ fontWeight: 700, letterSpacing: "0.1em" }}
        >
          ADMINISTRATION
        </Typography>
        <Typography component="h1" variant="h4" sx={{ mt: 0.5 }}>
          Reports
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.75 }}>
          A rolling two-week view of activity across the workspace.
        </Typography>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
        }}
      >
        <ReportCard
          label="Entries added · last 7 days"
          value={String(stats.currentWeekEntryCount)}
          caption={changeText}
          icon={<RestaurantOutlined />}
        />
        <ReportCard
          label="Entries · previous 7 days"
          value={String(stats.previousWeekEntryCount)}
          caption="The seven days immediately before the current period"
          icon={<InsightsOutlined />}
        />
        <ReportCard
          label="Average calories per user"
          value={`${formatCalories(stats.averageCaloriesPerUser)} kcal`}
          caption={`Last 7 days · ${stats.activeUserCount} active ${stats.activeUserCount === 1 ? "user" : "users"}`}
          icon={<GroupsOutlined />}
        />
      </Box>

      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 }, borderColor: "divider", borderRadius: 3.5 }}
      >
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6">Food entries by day</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Compare daily activity across the previous and current 7-day periods.
          </Typography>
        </Box>
        <Box
          role="img"
          aria-label="Bar chart showing daily food entries over the last 14 days"
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(14, minmax(0, 1fr))",
            alignItems: "end",
            gap: { xs: 0.5, sm: 1 },
            height: 190,
            overflowX: "auto",
          }}
        >
          {stats.dailyActivity.map((day) => {
            const height = Math.max(4, (day.count / maximumCount) * 145);
            return (
              <Stack
                key={day.date.toISOString()}
                spacing={0.75}
                sx={{
                  minWidth: 16,
                  height: "100%",
                  alignItems: "center",
                  justifyContent: "flex-end",
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {day.count || ""}
                </Typography>
                <Box
                  sx={{
                    width: "100%",
                    minHeight: 4,
                    height,
                    borderRadius: 1,
                    bgcolor:
                      day.period === "current" ? "primary.main" : "primary.light",
                  }}
                  title={`${day.count} entries`}
                />
                <Typography variant="caption" color="text.secondary">
                  {day.date.getDate()}
                </Typography>
              </Stack>
            );
          })}
        </Box>
        <Stack
          direction="row"
          spacing={2.5}
          sx={{ mt: 2.5, flexWrap: "wrap", rowGap: 1 }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: "primary.light" }} />
            <Typography variant="caption" color="text.secondary">
              Previous 7 days
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: "primary.main" }} />
            <Typography variant="caption" color="text.secondary">
              Last 7 days
            </Typography>
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
}
