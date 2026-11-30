import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddOutlined from "@mui/icons-material/AddOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import {
  createAdminFoodEntry,
  deleteAdminFoodEntry,
  getAdminUsers,
  getAllFoodEntries,
  updateAdminFoodEntry,
} from "../api/admin";
import type { AdminUser } from "../api/admin";
import DateRangeFilter from "../components/DateRangeFilter";
import FoodEntriesTable from "../components/FoodEntriesTable";
import FoodEntryDialog from "../components/FoodEntryDialog";
import type { FoodEntry, FoodEntryDraft } from "../types/foodEntry";

interface MetricCardProps {
  label: string;
  value: string;
  caption: string;
  icon: ReactNode;
}

interface PaginationMetadata {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const initialPagination: PaginationMetadata = {
  page: 1,
  pageSize: 20,
  total: 0,
  totalPages: 0,
};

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

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim()
    ? error.message
    : fallback;
}

export default function AdminDashboard() {
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMetadata>(initialPagination);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [userFilter, setUserFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FoodEntry | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<FoodEntry | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const requestSequenceRef = useRef(0);
  const deletingRef = useRef(false);

  useEffect(() => {
    let active = true;
    setUsersLoading(true);
    setUsersError(null);

    void getAdminUsers()
      .then((loadedUsers) => {
        if (active) setUsers(loadedUsers);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setUsersError(errorMessage(loadError, "Unable to load users."));
        }
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const requestSequence = ++requestSequenceRef.current;
    setLoading(true);
    setError(null);

    const filters = {
      page,
      pageSize,
      ...(userFilter ? { userId: userFilter } : {}),
      ...(fromDate ? { from: fromDate } : {}),
      ...(toDate ? { to: toDate } : {}),
      ...(search ? { search } : {}),
    };

    void getAllFoodEntries(filters)
      .then((result) => {
        if (!active || requestSequence !== requestSequenceRef.current) return;
        setEntries(result.entries);
        setPagination(result.pagination);
        if (result.pagination.totalPages === 0 && page !== 1) {
          setPage(1);
        } else if (result.pagination.totalPages > 0 && page > result.pagination.totalPages) {
          setPage(result.pagination.totalPages);
        }
      })
      .catch((loadError: unknown) => {
        if (active && requestSequence === requestSequenceRef.current) {
          setError(errorMessage(loadError, "Unable to load food entries."));
        }
      })
      .finally(() => {
        if (active && requestSequence === requestSequenceRef.current) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    fromDate,
    page,
    pageSize,
    refreshVersion,
    search,
    toDate,
    userFilter,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  function closeEntryDialog(): void {
    setDialogOpen(false);
    setEditingEntry(null);
  }

  async function saveEntry(draft: FoodEntryDraft): Promise<void> {
    const input = {
      userId: draft.user.id,
      foodName: draft.foodName,
      calories: draft.calories,
      consumedAt: draft.consumedAt,
    };

    if (editingEntry) {
      await updateAdminFoodEntry(editingEntry.id, input);
    } else {
      await createAdminFoodEntry(input);
    }

    setRefreshVersion((version) => version + 1);
  }

  async function confirmDelete(): Promise<void> {
    if (!entryToDelete || deletingRef.current) return;

    deletingRef.current = true;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteAdminFoodEntry(entryToDelete.id);
      setEntryToDelete(null);
      setRefreshVersion((version) => version + 1);
    } catch (deleteFailure) {
      setDeleteError(errorMessage(deleteFailure, "Unable to delete entry."));
    } finally {
      deletingRef.current = false;
      setDeleteLoading(false);
    }
  }

  const representedUsers = new Set(entries.map((entry) => entry.userId)).size;
  const pageCount = Math.max(1, pagination.totalPages);
  const firstResult =
    pagination.total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = Math.min(page * pageSize, pagination.total);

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
            Manage food entries across all users.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddOutlined />}
          disabled={usersLoading || users.length === 0}
          onClick={() => {
            setEditingEntry(null);
            setDialogOpen(true);
          }}
          sx={{ borderRadius: 2 }}
        >
          Add entry
        </Button>
      </Box>

      {usersError && <Alert severity="error">{usersError}</Alert>}
      {!usersLoading && !usersError && users.length === 0 && (
        <Alert severity="info" variant="outlined">
          There are no users available for food entries.
        </Alert>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {loading && (
        <Alert
          severity="info"
          icon={<CircularProgress color="inherit" size={18} />}
          variant="outlined"
        >
          Loading food entries…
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
          label="Food entries"
          value={pagination.total.toLocaleString()}
          caption="Matching current filters"
          icon={<RestaurantOutlined />}
        />
        <MetricCard
          label="Users represented"
          value={String(representedUsers)}
          caption="On this page of results"
          icon={<GroupsOutlined />}
        />
        <MetricCard
          label="Current page"
          value={`${page} / ${pageCount}`}
          caption={`${entries.length} entries displayed`}
          icon={<InsightsOutlined />}
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "minmax(200px, 0.65fr) minmax(220px, 1fr)",
          },
          gap: 2,
        }}
      >
        <FormControl size="small" fullWidth>
          <InputLabel id="admin-user-filter-label">User</InputLabel>
          <Select
            labelId="admin-user-filter-label"
            label="User"
            value={userFilter}
            onChange={(event) => {
              setUserFilter(event.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">All users</MenuItem>
            {users.map((user) => (
              <MenuItem key={user.id} value={user.id}>
                {user.name} ({user.role})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          size="small"
          label="Search food or user"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 100 } }}
        />
      </Box>

      <DateRangeFilter
        startDate={fromDate}
        endDate={toDate}
        onStartDateChange={(value) => {
          setFromDate(value);
          setPage(1);
        }}
        onEndDateChange={(value) => {
          setToDate(value);
          setPage(1);
        }}
      />

      {!loading && !error && entries.length > 0 && (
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
          description="Create, update, and remove entries from any user"
        />
      )}
      {!loading && !error && entries.length === 0 && (
        <FoodEntriesTable
          entries={[]}
          onAddEntry={() => {
            setEditingEntry(null);
            setDialogOpen(true);
          }}
          showUser
          showAddButton={false}
          title="All food entries"
          description="Create, update, and remove entries from any user"
        />
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}
        >
          <Typography variant="body2" color="text.secondary">
            Showing {firstResult}–{lastResult} of {pagination.total}
          </Typography>
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: "center", justifyContent: "flex-end" }}
          >
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel id="admin-page-size-label">Page size</InputLabel>
              <Select
                labelId="admin-page-size-label"
                label="Page size"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50, 100].map((size) => (
                  <MenuItem key={size} value={size}>
                    {size}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Pagination
              count={pageCount}
              page={Math.min(page, pageCount)}
              onChange={(_, selectedPage) => setPage(selectedPage)}
              color="primary"
            />
          </Stack>
        </Stack>
      )}

      <FoodEntryDialog
        open={dialogOpen}
        onClose={closeEntryDialog}
        onSave={saveEntry}
        entry={editingEntry}
        users={users}
      />

      <Dialog
        open={Boolean(entryToDelete)}
        onClose={() => {
          if (!deletingRef.current) {
            setEntryToDelete(null);
            setDeleteError(null);
          }
        }}
        aria-labelledby="admin-delete-entry-title"
      >
        <DialogTitle id="admin-delete-entry-title">
          Delete food entry?
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography color="text.secondary">
              {entryToDelete
                ? `Remove “${entryToDelete.foodName}” from ${entryToDelete.userName}’s food log? This cannot be undone.`
                : ""}
            </Typography>
            {deleteError && <Alert severity="error">{deleteError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => {
              if (!deletingRef.current) {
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
            onClick={() => void confirmDelete()}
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
