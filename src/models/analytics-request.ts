import { DataTypes } from "sequelize";
import { sequelize } from "../config/db";

export const AnalyticsRequestModel = sequelize.define(
  "analytics_requests",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },

    cities: {
      type: DataTypes.JSON,
      allowNull: false
    },

    threshold: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      // allow proper typing for `this` inside getter
      get(this: any) {
        return Number(this.getDataValue("threshold"));
      }
    },

    averageTemperature: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      field: "average_temperature",
      get(this: any) {
        return Number(this.getDataValue("averageTemperature"));
      }
    },

    highestCity: {
      type: DataTypes.STRING(120),
      allowNull: false,
      field: "highest_city"
    },

    highestTemp: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      field: "highest_temp",
      get(this: any) {
        return Number(this.getDataValue("highestTemp"));
      }
    },

    lowestCity: {
      type: DataTypes.STRING(120),
      allowNull: false,
      field: "lowest_city"
    },

    lowestTemp: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      field: "lowest_temp",
      get(this: any) {
        return Number(this.getDataValue("lowestTemp"));
      }
    },

    hotCities: {
      type: DataTypes.JSON,
      allowNull: false,
      field: "hot_cities"
    },

    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "created_at",
      defaultValue: DataTypes.NOW
    }
  },
  {
    freezeTableName: true,
    timestamps: false
  }
);
