import { DataTypes } from "sequelize";
import { DailyForecast } from "./weather";
import { sequelize } from "../config/db";

export const CityWeatherCacheModel = sequelize.define(
  "city_weather_cache",
  {
    city: {
      type: DataTypes.STRING(120),
      primaryKey: true,
      allowNull: false
    },
    provider: {
      type: DataTypes.STRING(40),
      allowNull: false
    },
    currentTemp: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      field: "current_temp",
      get(this: any) {
        return Number(this.getDataValue("currentTemp"));
      }
    },
    forecastMin: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      field: "forecast_min",
      get(this: any) {
        return Number(this.getDataValue("forecastMin"));
      }
    },
    forecastMax: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      field: "forecast_max",
      get(this: any) {
        return Number(this.getDataValue("forecastMax"));
      }
    },
    forecastJson: {
      type: DataTypes.JSON,
      allowNull: false,
      field: "forecast_json"
    },
    fetchedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "fetched_at",
      defaultValue: DataTypes.NOW
    }
  },
  {
    freezeTableName: true,
    timestamps: false
  }
);
