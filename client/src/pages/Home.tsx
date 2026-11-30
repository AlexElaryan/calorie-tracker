import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import { getCurrentUser } from "../api/auth";
import {
  createFoodEntry,
  deleteFoodEntry,
  getFoodEntries,
  updateFoodEntry,
} from "../api/foodEntries";
import CalorieSummary from "../components/CalorieSummary";
import CalorieLimitWarning from "../components/CalorieLimitWarning";
import DateRangeFilter from "../components/DateRangeFilter";
import FoodEntriesTable from "../components/FoodEntriesTable";
import FoodEntryDialog from "../components/FoodEntryDialog";
import type { AuthUser } from "../types/auth";
import type { FoodEntry, FoodEntryDraft } from "../types/foodEntry";
import {
  filterFoodEntries,
  getCalorieSummaryEntries,
  getExceededCalorieDays,
  localDateKey,
} from "../utils/foodEntries";

interface SnapshotMetricProps {
  icon: ReactNode;
  label: string;
  value: string;
  caption: string;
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

export default function Home() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [entriesError, setEntriesError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [editingEntry, setEditingEntry] = useState<FoodEntry | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<FoodEntry | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteInProgressRef = useRef(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);
  const dailyGoal = currentUser?.calorieLimit ?? 2100;

  useEffect(() => {
    let isActive = true;

    async function loadUser(): Promise<void> {
      try {
        const user = await getCurrentUser();

        if (isActive) {
          setCurrentUser(user);
        }
      } catch (error) {
        if (isActive) {
          setUserError(
            error instanceof Error && error.message.trim()
              ? error.message
              : "Unable to load your account. Please try again.",
          );
        }
      } finally {
        if (isActive) {
          setUserLoading(false);
        }
      }
    }

    void loadUser();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    async function loadEntries(): Promise<void> {
      try {
        const loadedEntries = await getFoodEntries();

        if (isActive) {
          setEntries(loadedEntries);
        }
      } catch (error) {
        if (isActive) {
          setEntriesError(
            error instanceof Error && error.message.trim()
              ? error.message
              : "Unable to load food entries. Please try again.",
          );
        }
      } finally {
        if (isActive) {
          setEntriesLoading(false);
        }
      }
    }

    void loadEntries();

    return () => {
      isActive = false;
    };
  }, []);

  //  useEffect(() => {
  //   console.log(2)
  //   if (currentUser) {
  //     console.log(1)
  //     setEntriesLoading(true);
  //   } else {
  //     return;
  //   }

  //   async function loadEntries(): Promise<void> {
  //     try {
  //       const loadedEntries = await getFoodEntries();
  //       loadedEntries ?? setEntries(loadedEntries);
  //     } catch (error) {
  //       setEntriesError(
  //         error instanceof Error && error.message.trim()
  //           ? error.message
  //           : "Unable to load food entries. Please try again.",
  //       );
  //     } finally {
  //       setEntriesLoading(false);
  //     }
  //   }

  //   void loadEntries();
  // }, [currentUser]);


  function openAddDialog(): void {
    if (!currentUser) return;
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

  async function saveEntry(draft: FoodEntryDraft): Promise<void> {
    const input = {
      foodName: draft.foodName,
      calories: draft.calories,
      consumedAt: draft.consumedAt,
    };

    if (editingEntry) {
      const updatedEntry = await updateFoodEntry(editingEntry.id, input);
      setEntries((currentEntries) =>
        currentEntries.map((entry) =>
          entry.id === updatedEntry.id ? updatedEntry : entry,
        ),
      );
      return;
    }

    const createdEntry = await createFoodEntry(input);
    setEntries((currentEntries) => [createdEntry, ...currentEntries]);
  }

  async function confirmDeleteEntry(): Promise<void> {
    if (!entryToDelete || deleteInProgressRef.current) return;

    deleteInProgressRef.current = true;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteFoodEntry(entryToDelete.id);
      setEntries((currentEntries) =>
        currentEntries.filter((entry) => entry.id !== entryToDelete.id),
      );
      setEntryToDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error && error.message.trim()
          ? error.message
          : "Unable to delete this food entry. Please try again.",
      );
    } finally {
      deleteInProgressRef.current = false;
      setDeleteLoading(false);
    }
  }

  const filteredEntries = filterFoodEntries(entries, startDate, endDate);

  const hasDateFilter = Boolean(startDate || endDate);
  const now = new Date();
  const today = localDateKey(now) ?? "";
  const summaryEntries = getCalorieSummaryEntries(
    entries,
    startDate,
    endDate,
    today,
  );
  const caloriesConsumed = summaryEntries.reduce(
    (total, entry) => total + entry.calories,
    0,
  );
  const mealCount = new Set(filteredEntries.map((entry) => entry.meal)).size;
  const exceededDays = getExceededCalorieDays(summaryEntries, dailyGoal);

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
          {greetingForHour(now.getHours())}, {currentUser?.name ?? "there"}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.75 }}>
          {hasDateFilter
            ? "Here’s your nutrition snapshot for the selected dates."
            : "Here’s your nutrition snapshot for today."}
        </Typography>
      </Box>

      {userLoading && (
        <Alert severity="info" variant="outlined">
          Loading your account…
        </Alert>
      )}
      {userError && (
        <Alert severity="error" variant="outlined">
          {userError}
        </Alert>
      )}
      {entriesLoading && (
        <Alert severity="info" variant="outlined">
          Loading your food entries…
        </Alert>
      )}
      {entriesError && (
        <Alert severity="error" variant="outlined">
          {entriesError}
        </Alert>
      )}

      <DateRangeFilter
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />

      {!userLoading && !entriesLoading && currentUser && (
        <CalorieLimitWarning days={exceededDays} calorieLimit={dailyGoal} />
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
        <CalorieSummary
          consumed={caloriesConsumed}
          dailyGoal={dailyGoal}
          dateFiltered={hasDateFilter}
        />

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
        onDeleteEntry={setEntryToDelete}
        showAddButton={Boolean(currentUser) && !entriesLoading}
      />
      <FoodEntryDialog
        open={dialogOpen}
        onClose={closeEntryDialog}
        onSave={saveEntry}
        entry={editingEntry}
        defaultUser={currentUser ?? undefined}
      />
      <Dialog
        open={Boolean(entryToDelete)}
        onClose={() => {
          if (!deleteLoading) {
            setEntryToDelete(null);
            setDeleteError(null);
          }
        }}
        aria-labelledby="delete-food-entry-title"
      >
        <DialogTitle id="delete-food-entry-title">
          Delete food entry?
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography color="text.secondary">
              {entryToDelete
                ? `Remove “${entryToDelete.foodName}” from your food log? This cannot be undone.`
                : ""}
            </Typography>
            {deleteError && <Alert severity="error">{deleteError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => {
              if (!deleteLoading) {
                setEntryToDelete(null);
                setDeleteError(null);
              }
            }}
            color="inherit"
            disabled={deleteLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={() => void confirmDeleteEntry()}
            color="error"
            variant="contained"
            disabled={deleteLoading}
            startIcon={
              deleteLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
          >
            {deleteLoading ? "Deleting…" : "Delete entry"}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}