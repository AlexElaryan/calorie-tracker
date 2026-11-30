import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from "@mui/material";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import {
  getAdminReports,
  type AdminReportMetricChange,
  type AdminReportUserStat,
  type AdminReportsResponse,
} from "../api/admin";

interface MetricCardProps {
  label: string;
  value: string;
  caption: string;
  icon: ReactNode;
}

type UserSortKey = "totalCalories" | "averageDailyCalories";
type SortDirection = "asc" | "desc";

const caloriesFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});
const countFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});
const signedFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  signDisplay: "always",
});

function MetricCard({ label, value, caption, icon }: MetricCardProps) {
  return (
    <Paper
      variant="outlined"
      sx={{ p: 2.5, borderColor: "divider", borderRadius: 3.5 }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Avatar
          variant="rounded"
          sx={{
            width: 44,
            height: 44,
            bgcolor: "primary.light",
            color: "primary.dark",
            borderRadius: 2.5,
          }}
        >
          {icon}
        </Avatar>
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

function formatCalories(value: number): string {
  return `${caloriesFormatter.format(value)} kcal`;
}

function formatCalendarDate(
  value: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;

  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  }).format(date);
}

function formatPeriod(period: AdminReportsResponse["periods"]["current"]): string {
  return `${formatCalendarDate(period.from, {
    month: "short",
    day: "numeric",
  })}–${formatCalendarDate(period.to, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}

function formatChange(
  change: AdminReportMetricChange,
  valueFormatter: (value: number) => string,
): string {
  const signedAbsolute =
    change.absolute === 0
      ? valueFormatter(0)
      : `${change.absolute > 0 ? "+" : "−"}${valueFormatter(
          Math.abs(change.absolute),
        )}`;
  const percentage =
    change.percentage === null
      ? "percentage unavailable (previous value was 0)"
      : `${signedFormatter.format(change.percentage)}%`;

  return `${signedAbsolute} vs previous 7-day period · ${percentage}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message.trim()
    ? error.message
    : "Unable to load admin reports.";
}

function sortUsers(
  users: AdminReportUserStat[],
  sortBy: UserSortKey,
  direction: SortDirection,
): AdminReportUserStat[] {
  const multiplier = direction === "desc" ? -1 : 1;
  return [...users].sort((first, second) => {
    const difference = first[sortBy] - second[sortBy];
    if (difference !== 0) return difference * multiplier;
    return first.userName.localeCompare(second.userName);
  });
}

export default function AdminReports() {
  const [report, setReport] = useState<AdminReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const [sortBy, setSortBy] = useState<UserSortKey>("averageDailyCalories");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);

    void getAdminReports(controller.signal)
      .then((loadedReport) => {
        if (active) setReport(loadedReport);
      })
      .catch((loadError: unknown) => {
        if (active && !controller.signal.aborted) {
          setError(errorMessage(loadError));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryVersion]);

  const sortedUsers = useMemo(
    () => (report ? sortUsers(report.users, sortBy, sortDirection) : []),
    [report, sortBy, sortDirection],
  );

  function changeSort(nextSort: UserSortKey): void {
    if (sortBy === nextSort) {
      setSortDirection((direction) =>
        direction === "desc" ? "asc" : "desc",
      );
      return;
    }
    setSortBy(nextSort);
    setSortDirection("desc");
  }

  const header = (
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
        Seven-calendar-day comparisons and regular-user calorie activity.
      </Typography>
    </Box>
  );

  if (!report) {
    return (
      <Stack spacing={{ xs: 3, sm: 3.5 }}>
        {header}
        {loading && (
          <Alert
            severity="info"
            icon={<CircularProgress color="inherit" size={18} />}
            variant="outlined"
          >
            Loading admin reports…
          </Alert>
        )}
        {error && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => setRetryVersion((version) => version + 1)}
              >
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}
      </Stack>
    );
  }

  const { current, previous, changes } = report.periods;
  const maxPeriodCalories = Math.max(
    current.totalCalories,
    previous.totalCalories,
    1,
  );
  const maxDailyCalories = Math.max(
    1,
    ...report.daily.map((day) => day.totalCalories),
  );
  const noPeriodActivity =
    current.entryCount === 0 && previous.entryCount === 0;

  return (
    <Stack spacing={{ xs: 3, sm: 3.5 }}>
      {header}

      <Typography variant="body2" color="text.secondary">
        Reporting timezone: {report.timezone} · Current period:{" "}
        {formatPeriod(current)} · Previous period: {formatPeriod(previous)}
      </Typography>

      {report.regularUserCount === 0 && (
        <Alert severity="info" variant="outlined">
          No regular users are available for reporting.
        </Alert>
      )}
      {report.regularUserCount > 0 && noPeriodActivity && (
        <Alert severity="info" variant="outlined">
          No food entries were logged in these two periods. Users with no
          activity are still included in the per-user statistics.
        </Alert>
      )}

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
        <MetricCard
          label="Calories added · current 7 days"
          value={formatCalories(current.totalCalories)}
          caption={`${formatPeriod(current)} · ${formatChange(
            changes.totalCalories,
            formatCalories,
          )}`}
          icon={<RestaurantOutlined />}
        />
        <MetricCard
          label="Entries added · current 7 days"
          value={countFormatter.format(current.entryCount)}
          caption={formatChange(changes.entryCount, (value) =>
            countFormatter.format(value),
          )}
          icon={<InsightsOutlined />}
        />
        <MetricCard
          label="Active users · current 7 days"
          value={countFormatter.format(current.activeUsers)}
          caption={formatChange(changes.activeUsers, (value) =>
            countFormatter.format(value),
          )}
          icon={<GroupsOutlined />}
        />
        <MetricCard
          label="Avg calories per regular user · current 7 days"
          value={formatCalories(current.averageCaloriesPerUser)}
          caption={formatChange(
            changes.averageCaloriesPerUser,
            formatCalories,
          )}
          icon={<InsightsOutlined />}
        />
        <MetricCard
          label="Avg daily calories per regular user"
          value={formatCalories(
            report.overallAverageDailyCaloriesPerUser,
          )}
          caption={`Current 7 days · population includes all ${countFormatter.format(
            report.regularUserCount,
          )} regular users`}
          icon={<GroupsOutlined />}
        />
      </Box>

      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 }, borderColor: "divider", borderRadius: 3.5 }}
      >
        <Box sx={{ mb: 2.5 }}>
          <Typography variant="h6">Calories: current vs previous period</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Calories added by regular users in each seven-day period.
          </Typography>
        </Box>
        <Stack spacing={2.25}>
          {[
            { label: `Previous · ${formatPeriod(previous)}`, period: previous, color: "primary.light" },
            { label: `Current · ${formatPeriod(current)}`, period: current, color: "primary.main" },
          ].map(({ label, period, color }) => (
            <Stack
              key={label}
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ alignItems: { sm: "center" } }}
            >
              <Typography variant="body2" sx={{ width: { sm: 190 }, flexShrink: 0 }}>
                {label}
              </Typography>
              <Box
                sx={{
                  height: 22,
                  flex: 1,
                  overflow: "hidden",
                  borderRadius: 1.5,
                  bgcolor: "background.default",
                }}
                role="img"
                aria-label={`${label}: ${formatCalories(period.totalCalories)}`}
              >
                <Box
                  sx={{
                    width: `${(period.totalCalories / maxPeriodCalories) * 100}%`,
                    minWidth: period.totalCalories > 0 ? 3 : 0,
                    height: "100%",
                    bgcolor: color,
                    borderRadius: 1.5,
                  }}
                />
              </Box>
              <Typography
                variant="body2"
                sx={{ width: { sm: 120 }, textAlign: { sm: "right" }, flexShrink: 0 }}
              >
                {formatCalories(period.totalCalories)}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Paper>

      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 }, borderColor: "divider", borderRadius: 3.5 }}
      >
        <Box sx={{ mb: 2.5 }}>
          <Typography variant="h6">Daily calories added · current 7 days</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Daily totals include zero-activity days and follow the reporting
            timezone.
          </Typography>
        </Box>
        <Box
          role="img"
          aria-label="Daily calories for the seven calendar days in the current period"
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            alignItems: "end",
            gap: { xs: 0.75, sm: 1.5 },
            height: 220,
            overflowX: "auto",
          }}
        >
          {report.daily.map((day) => {
            const height =
              day.totalCalories === 0
                ? 4
                : Math.max(8, (day.totalCalories / maxDailyCalories) * 155);
            const dateLabel = formatCalendarDate(day.date, {
              month: "short",
              day: "numeric",
            });
            return (
              <Stack
                key={day.date}
                spacing={0.75}
                sx={{
                  minWidth: 36,
                  height: "100%",
                  alignItems: "center",
                  justifyContent: "flex-end",
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {caloriesFormatter.format(day.totalCalories)}
                </Typography>
                <Box
                  title={`${dateLabel}: ${formatCalories(day.totalCalories)}, ${day.entryCount} ${
                    day.entryCount === 1 ? "entry" : "entries"
                  }, ${day.activeUsers} active ${
                    day.activeUsers === 1 ? "user" : "users"
                  }`}
                  sx={{
                    width: "72%",
                    minHeight: 4,
                    height,
                    borderRadius: 1,
                    bgcolor: "primary.main",
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  {dateLabel}
                </Typography>
              </Stack>
            );
          })}
        </Box>
      </Paper>

      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 }, borderColor: "divider", borderRadius: 3.5 }}
      >
        <Box sx={{ mb: 2.5 }}>
          <Typography variant="h6">Per-user calorie statistics</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Totals cover entries added {formatPeriod(current)}. Daily averages
            divide by seven and include users with no entries.
          </Typography>
        </Box>
        <TableContainer>
          <Table size="small" aria-label="Per-user calorie statistics">
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell align="right" sortDirection={sortBy === "totalCalories" ? sortDirection : false}>
                  <TableSortLabel
                    active={sortBy === "totalCalories"}
                    direction={sortBy === "totalCalories" ? sortDirection : "asc"}
                    onClick={() => changeSort("totalCalories")}
                  >
                    Total calories
                  </TableSortLabel>
                </TableCell>
                <TableCell align="right" sortDirection={sortBy === "averageDailyCalories" ? sortDirection : false}>
                  <TableSortLabel
                    active={sortBy === "averageDailyCalories"}
                    direction={
                      sortBy === "averageDailyCalories" ? sortDirection : "asc"
                    }
                    onClick={() => changeSort("averageDailyCalories")}
                  >
                    Average daily calories
                  </TableSortLabel>
                </TableCell>
                <TableCell align="right">Entries</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sortedUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    <Typography color="text.secondary" sx={{ py: 2 }}>
                      No regular users to display.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                sortedUsers.map((user) => (
                  <TableRow key={user.userId} hover>
                    <TableCell component="th" scope="row">
                      {user.userName}
                    </TableCell>
                    <TableCell align="right">
                      {formatCalories(user.totalCalories)}
                    </TableCell>
                    <TableCell align="right">
                      {formatCalories(user.averageDailyCalories)}
                    </TableCell>
                    <TableCell align="right">
                      {countFormatter.format(user.entryCount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}
