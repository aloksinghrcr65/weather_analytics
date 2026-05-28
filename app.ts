import cors from "cors";
import express from "express";
import helmet from "helmet";
import analyticsRoutes from "./src/routes/analytics";
import { errorHandler } from "./src/middlewares/error";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/analytics", analyticsRoutes);
app.use(errorHandler);

export default app;
