import { sequelize } from "./db";

// import models so they register themselves against `sequelize`
import "../models/city-weather-cache";
import "../models/analytics-request";

export async function initDatabase(): Promise<void> {
  await sequelize.authenticate();
  await sequelize.sync();
  console.log("Database connected successfully");
}

export { sequelize };
