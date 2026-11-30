import cors from "cors";
import express from "express";
import adminRouter from "./routes/admin.routes";
import authRouter from "./routes/auth.routes";
import foodsRouter from "./routes/foods.routes";
import foodEntriesRouter from "./routes/foodEntries.routes";
import healthRouter from "./routes/health.routes";

const app = express();

app.use(express.json());
app.use(cors());

app.get("/", (_req, res) => {
    res.json({ message: "Hello World!" });
});

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/food-entries", foodEntriesRouter);
app.use("/api/foods", foodsRouter);
app.use("/api/admin", adminRouter);

export default app;