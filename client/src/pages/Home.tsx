import type { ReactNode } from "react";
import {
  Alert,
  Box,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import CalorieSummary from "../components/CalorieSummary";
import FoodEntriesTable from "../components/FoodEntriesTable";
import DateRangeFilter from "../components/DateRangeFilter";
import { mockFoodEntries } from "../data/mockFoodEntries";
import { currentMockUser } from "../data/mockUsers";
import { useState } from "react";
import FoodEntryDialog from "../components/FoodEntryDialog";
import type { FoodEntry, FoodEntryDraft, MealType } from "../types/foodEntry";

interface SnapshotMetricProps {
  icon: ReactNode;
  label: string;
  value: string;
  caption: string;
}

const dailyGoal = 2100;

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function SnapshotMetric({ icon, label, value, caption }: SnapshotMetricProps) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: "center" }}
    >
      <Box
        sx={{
          width: 42,
          height: 42,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          borderRadius: 2.5,
          bgcolor: "primary.light",
          color: "primary.main",
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h6" sx={{ lineHeight: 1.25 }}>
          {value}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {caption}
        </Typography>
      </Box>
    </Stack>
  );
}

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function mealForTime(date: Date): MealType {
  const hour = date.getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 15) return "Lunch";
  if (hour < 18) return "Snack";
  return "Dinner";
}

export default function Home() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [entries, setEntries] = useState(mockFoodEntries);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [editingEntry, setEditingEntry] = useState<FoodEntry | null>(null);

  function openAddDialog(): void {
    setEditingEntry(null);
    setDialogOpen(true);
  }

  function openEditDialog(entry: FoodEntry): void {
    setEditingEntry(entry);
    setDialogOpen(true);
  }

  function closeEntryDialog(): void {
    setDialogOpen(false);
    setEditingEntry(null);
  }

  function saveEntry(draft: FoodEntryDraft): void {
    const updatedEntry: FoodEntry = {
      id: editingEntry?.id ?? crypto.randomUUID(),
      userId: draft.user.id,
      userName: draft.user.name,
      foodName: draft.foodName,
      calories: draft.calories,
      consumedAt: draft.consumedAt,
      createdAt: editingEntry?.createdAt ?? new Date(),
      meal: mealForTime(draft.consumedAt),
    };

    setEntries((currentEntries) =>
      editingEntry
        ? currentEntries.map((entry) =>
            entry.id === editingEntry.id ? updatedEntry : entry,
          )
        : [updatedEntry, ...currentEntries],
    );
  }

  const filteredEntries = entries
    .filter((entry) => {
      const entryDate = localDateKey(entry.consumedAt);
      return (
        (!startDate || entryDate >= startDate) &&
        (!endDate || entryDate <= endDate)
      );
    })
    .sort((first, second) => second.consumedAt.getTime() - first.consumedAt.getTime());

  const hasDateFilter = Boolean(startDate || endDate);
  const caloriesConsumed = filteredEntries.reduce(
    (total, entry) => total + entry.calories,
    0,
  );
  const mealCount = new Set(filteredEntries.map((entry) => entry.meal)).size;
  const datesToCheck = hasDateFilter
    ? new Set(filteredEntries.map((entry) => localDateKey(entry.consumedAt)))
    : new Set([localDateKey(new Date())]);
  const dailyCalories = entries.reduce<Map<string, number>>((totals, entry) => {
    const key = localDateKey(entry.consumedAt);
    totals.set(key, (totals.get(key) ?? 0) + entry.calories);
    return totals;
  }, new Map());
  const limitReachedDates = [...datesToCheck].filter(
    (date) => (dailyCalories.get(date) ?? 0) >= dailyGoal,
  );

  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  return (
    <Stack id="dashboard" spacing={{ xs: 3, sm: 3.5 }}>
      <Box>
        <Typography
          variant="overline"
          color="primary.main"
          sx={{ fontWeight: 700, letterSpacing: "0.1em" }}
        >
          {dateLabel}
        </Typography>
        <Typography
          component="h1"
          variant="h4"
          sx={{ mt: 0.5, fontSize: { xs: 28, sm: 34 } }}
        >
          {greetingForHour(now.getHours())}, Alex
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.75 }}>
          {hasDateFilter
            ? "Here’s your nutrition snapshot for the selected dates."
            : "Here’s your nutrition snapshot for today."}
        </Typography>
      </Box>

      <DateRangeFilter
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />

      {limitReachedDates.length > 0 && (
        <Alert severity="warning" variant="outlined">
          The {dailyGoal.toLocaleString()} calorie daily limit has been reached
          on{" "}
          {limitReachedDates
            .map((date) =>
              new Intl.DateTimeFormat("en-US", {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              }).format(new Date(`${date}T12:00:00Z`)),
            )
            .join(", ")}
          .
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1.65fr) minmax(250px, 0.85fr)",
          },
          gap: 2.5,
        }}
      >
        <CalorieSummary consumed={caloriesConsumed} dailyGoal={dailyGoal} />

        <Paper
          variant="outlined"
          sx={{
            p: { xs: 2.5, sm: 3 },
            borderColor: "divider",
            borderRadius: 3.5,
          }}
        >
          <Typography variant="h6" sx={{ mb: 2.25 }}>
            In this view
          </Typography>
          <Stack spacing={2}>
            <SnapshotMetric
              icon={<RestaurantOutlined />}
              label="Food entries"
              value={String(filteredEntries.length)}
              caption="matching filters"
            />
            <Divider />
            <SnapshotMetric
              icon={<AccessTimeOutlined />}
              label="Meals covered"
              value={String(mealCount)}
              caption="meal types represented"
            />
          </Stack>
        </Paper>
      </Box>

      <FoodEntriesTable
        entries={filteredEntries}
        onAddEntry={openAddDialog}
        onEditEntry={openEditDialog}
      />
      <FoodEntryDialog
        open={dialogOpen}
        onClose={closeEntryDialog}
        onSave={saveEntry}
        entry={editingEntry}
        defaultUser={currentMockUser}
      />
    </Stack>
  );
}