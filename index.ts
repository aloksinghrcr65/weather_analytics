import "dotenv/config";
import app from "./app";
import { initDatabase } from "./src/config/database";

const port = Number(process.env.PORT || 3000);

async function startServer(): Promise<void> {
  await initDatabase();

  app.listen(port, () => {
    console.log(`Weather Analytics API running on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
