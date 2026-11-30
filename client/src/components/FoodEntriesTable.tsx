import {
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import type { FoodEntry } from "../types/foodEntry";

interface FoodEntriesTableProps {
  entries: FoodEntry[];
  onAddEntry: () => void;
  onEditEntry?: (entry: FoodEntry) => void;
  onDeleteEntry?: (entry: FoodEntry) => void;
  showUser?: boolean;
  showAddButton?: boolean;
  title?: string;
  description?: string;
}

function formatConsumedAt(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function FoodEntriesTable({
  entries,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  showUser = false,
  showAddButton = true,
  title = "Food entries",
  description = "Review the foods and calories you’ve logged",
}: FoodEntriesTableProps) {
  const hasActions = Boolean(onEditEntry || onDeleteEntry);
  const columnCount = 4 + Number(showUser) + Number(hasActions);

  return (
    <Paper
      id="food-log"
      variant="outlined"
      sx={{ borderColor: "divider", borderRadius: 3.5, overflow: "hidden" }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          gap: 2,
          flexWrap: "wrap",
          p: { xs: 2.25, sm: 3 },
        }}
      >
        <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
          <Typography variant="h6">{title}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            {description}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
          {showAddButton && (
            <Button
              aria-label="Add food entry"
              size="small"
              variant="contained"
              startIcon={<AddIcon />}
              onClick={onAddEntry}
              sx={{
                flexShrink: 0,
                borderRadius: 2,
                height: 31
              }}
            >
              Add entry
            </Button>
          )}
          <Chip
            size="small"
            label={`${entries.length} ${entries.length === 1 ? "entry" : "entries"}`}
            sx={{
              bgcolor: "primary.light",
              color: "primary.dark",
              fontWeight: 700,
              height: 31
            }}
          />
        </Box>
      </Box>

      <TableContainer>
        <Table aria-label="Food entries" size="medium">
          <TableHead>
            <TableRow sx={{ bgcolor: "#FAFBFA" }}>
              <TableCell
                sx={{
                  pl: { xs: 2.25, sm: 3 },
                  color: "text.secondary",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                FOOD
              </TableCell>
              {showUser && (
                <TableCell
                  sx={{
                    display: { xs: "none", md: "table-cell" },
                    color: "text.secondary",
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                  }}
                >
                  USER
                </TableCell>
              )}
              <TableCell
                sx={{
                  display: { xs: "none", sm: "table-cell" },
                  color: "text.secondary",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                MEAL
              </TableCell>
              <TableCell
                sx={{
                  display: { xs: "none", sm: "table-cell" },
                  color: "text.secondary",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                CONSUMED
              </TableCell>
              <TableCell
                align="right"
                sx={{
                  pr: { xs: 2.25, sm: 3 },
                  color: "text.secondary",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                CALORIES
              </TableCell>
              {hasActions && <TableCell align="right">ACTIONS</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {entries.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnCount} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">
                    No food entries match this view.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {entries.map((entry) => (
              <TableRow
                key={entry.id}
                sx={{ "&:last-child td": { borderBottom: 0 } }}
              >
                <TableCell sx={{ pl: { xs: 2.25, sm: 3 }, py: 1.75 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Avatar
                      variant="rounded"
                      sx={{
                        width: 38,
                        height: 38,
                        bgcolor: "primary.light",
                        color: "primary.dark",
                        borderRadius: 2,
                      }}
                    >
                      <RestaurantOutlined fontSize="small" />
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{ fontWeight: 700 }}
                      >
                        {entry.foodName}
                      </Typography>
                      {showUser && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: { xs: "block", md: "none" }, mt: 0.25 }}
                        >
                          {entry.userName}
                        </Typography>
                      )}
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: { xs: "block", sm: "none" }, mt: 0.25 }}
                      >
                        {formatConsumedAt(entry.consumedAt)}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                {showUser && (
                  <TableCell
                    sx={{ display: { xs: "none", md: "table-cell" } }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {entry.userName}
                    </Typography>
                  </TableCell>
                )}
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                  <Typography variant="body2" color="text.secondary">
                    {entry.meal}
                  </Typography>
                </TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                  <Typography variant="body2" color="text.secondary">
                    {formatConsumedAt(entry.consumedAt)}
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ pr: { xs: 2.25, sm: 3 } }}>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{ fontWeight: 700 }}
                  >
                    {entry.calories}{" "}
                    <Box
                      component="span"
                      sx={{ color: "text.secondary", fontWeight: 400 }}
                    >
                      kcal
                    </Box>
                  </Typography>
                </TableCell>
                {hasActions && (
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    {onEditEntry && (
                      <IconButton
                        aria-label={`Edit food entry: ${entry.foodName}`}
                        size="small"
                        onClick={() => onEditEntry(entry)}
                      >
                        <EditOutlined fontSize="small" />
                      </IconButton>
                    )}
                    {onDeleteEntry && (
                      <IconButton
                        aria-label={`Delete food entry: ${entry.foodName}`}
                        size="small"
                        color="error"
                        onClick={() => onDeleteEntry(entry)}
                      >
                        <DeleteOutlined fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
