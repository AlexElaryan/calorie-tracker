import { useState, type ReactNode } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import AddOutlined from "@mui/icons-material/AddOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import FoodEntriesTable from "../components/FoodEntriesTable";
import FoodEntryDialog from "../components/FoodEntryDialog";
import { currentMockUser, mockUsers } from "../data/mockUsers";
import type { FoodEntry, FoodEntryDraft, MealType } from "../types/foodEntry";
import { getAdminReportStats } from "../utils/adminStats";

interface AdminDashboardProps {
  entries: FoodEntry[];
  onEntriesChange: (entries: FoodEntry[]) => void;
}

interface MetricCardProps {
  label: string;
  value: string;
  caption: string;
  icon: ReactNode;
}

function mealForTime(date: Date): MealType {
  const hour = date.getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 15) return "Lunch";
  if (hour < 18) return "Snack";
  return "Dinner";
}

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
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
        {caption}
      </Typography>
    </Paper>
  );
}

export default function AdminDashboard({
  entries,
  onEntriesChange,
}: AdminDashboardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FoodEntry | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<FoodEntry | null>(null);
  const stats = getAdminReportStats(entries);
  const userCount = new Set(entries.map((entry) => entry.userId)).size;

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

    onEntriesChange(
      editingEntry
        ? entries.map((entry) =>
            entry.id === editingEntry.id ? updatedEntry : entry,
          )
        : [updatedEntry, ...entries],
    );
  }

  function deleteEntry(): void {
    if (!entryToDelete) return;
    onEntriesChange(entries.filter((entry) => entry.id !== entryToDelete.id));
    setEntryToDelete(null);
  }

  return (
    <Stack spacing={{ xs: 3, sm: 3.5 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          gap: 2,
          flexWrap: "wrap",
        }}
      >
        <Box>
          <Typography
            variant="overline"
            color="primary.main"
            sx={{ fontWeight: 700, letterSpacing: "0.1em" }}
          >
            ADMINISTRATION
          </Typography>
          <Typography component="h1" variant="h4" sx={{ mt: 0.5 }}>
            Admin dashboard
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            Manage food entries across the demo workspace.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddOutlined />}
          onClick={() => {
            setEditingEntry(null);
            setDialogOpen(true);
          }}
          sx={{ borderRadius: 2 }}
        >
          Add entry
        </Button>
      </Box>

      <Alert severity="info" variant="outlined">
        This admin workspace uses mock data. Changes are kept in the current
        browser session only.
      </Alert>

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
          label="Food entries"
          value={String(entries.length)}
          caption="All entries in the workspace"
          icon={<RestaurantOutlined />}
        />
        <MetricCard
          label="Users represented"
          value={String(userCount)}
          caption="Users with at least one entry"
          icon={<GroupsOutlined />}
        />
        <MetricCard
          label="Added in the last 7 days"
          value={String(stats.currentWeekEntryCount)}
          caption="Compared with the previous 7 days"
          icon={<InsightsOutlined />}
        />
      </Box>

      <FoodEntriesTable
        entries={entries}
        onAddEntry={() => {
          setEditingEntry(null);
          setDialogOpen(true);
        }}
        onEditEntry={(entry) => {
          setEditingEntry(entry);
          setDialogOpen(true);
        }}
        onDeleteEntry={setEntryToDelete}
        showUser
        showAddButton={false}
        title="All food entries"
        description="Create, update, and remove entries from any demo user"
      />

      <FoodEntryDialog
        open={dialogOpen}
        onClose={closeEntryDialog}
        onSave={saveEntry}
        entry={editingEntry}
        users={mockUsers}
        defaultUser={currentMockUser}
      />

      <Dialog
        open={Boolean(entryToDelete)}
        onClose={() => setEntryToDelete(null)}
        aria-labelledby="delete-entry-title"
      >
        <DialogTitle id="delete-entry-title">Delete food entry?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            {entryToDelete
              ? `Remove “${entryToDelete.foodName}” from ${entryToDelete.userName}’s food log? This cannot be undone.`
              : ""}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setEntryToDelete(null)} color="inherit">
            Cancel
          </Button>
          <Button onClick={deleteEntry} color="error" variant="contained">
            Delete entry
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
