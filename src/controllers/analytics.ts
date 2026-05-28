import axios from "axios";
import { NextFunction, Request, Response } from "express";
import { Model, Op } from "sequelize";
import { AnalyticsRequestModel } from "../models/analytics-request";
import { CityWeatherCacheModel } from "../models/city-weather-cache";
import { CitiesAnalytics, CityAnalytics, CityWeather, DailyForecast } from "../models/weather";
import { AppError } from "../utils/error";

interface OpenWeatherCurrentResponse {
  name: string;
  main: {
    temp: number;
  };
}

interface OpenWeatherForecastResponse {
  city: {
    name: string;
  };
  list: Array<{
    dt_txt: string;
    main: {
      temp_min: number;
      temp_max: number;
    };
  }>;
}

interface WeatherApiResponse {
  location: {
    name: string;
  };
  current: {
    temp_c: number;
  };
  forecast: {
    forecastday: Array<{
      date: string;
      day: {
        mintemp_c: number;
        maxtemp_c: number;
      };
    }>;
  };
}

function round(value: number): number {
  return Number(value.toFixed(2));
}

function parseCities(input: unknown): string[] {
  if (!Array.isArray(input)) {
    throw new AppError(400, "cities must be an array of city names");
  }

  const cities = input
    .filter((city): city is string => typeof city === "string")
    .map((city) => city.trim())
    .filter(Boolean);

  if (cities.length === 0) {
    throw new AppError(400, "cities must contain at least one city name");
  }

  return [...new Set(cities)];
}

function summarizeOpenWeatherForecast(response: OpenWeatherForecastResponse): DailyForecast[] {
  const byDate = new Map<string, { min: number; max: number }>();

  for (const item of response.list) {
    const date = item.dt_txt.slice(0, 10);
    const current = byDate.get(date);

    byDate.set(date, {
      min: current ? Math.min(current.min, item.main.temp_min) : item.main.temp_min,
      max: current ? Math.max(current.max, item.main.temp_max) : item.main.temp_max
    });
  }

  return Array.from(byDate.entries())
    .slice(0, 5)
    .map(([date, temps]) => ({
      date,
      minTemp: round(temps.min),
      maxTemp: round(temps.max)
    }));
}

function getForecastBounds(forecast: DailyForecast[]): { forecastMin: number; forecastMax: number } {
  return {
    forecastMin: Math.min(...forecast.map((day) => day.minTemp)),
    forecastMax: Math.max(...forecast.map((day) => day.maxTemp))
  };
}

function getHighestForecastDay(forecast: DailyForecast[]): DailyForecast {
  return forecast.reduce((highest, current) => (current.maxTemp > highest.maxTemp ? current : highest), forecast[0]);
}

function mapWeatherCache(row: Model): CityWeather {
  return {
    city: row.get("city") as string,
    provider: row.get("provider") as string,
    currentTemp: Number(row.get("currentTemp")),
    forecastMin: Number(row.get("forecastMin")),
    forecastMax: Number(row.get("forecastMax")),
    forecast: row.get("forecastJson") as DailyForecast[],
    fetchedAt: row.get("fetchedAt") as Date
  };
}

async function fetchFromOpenWeather(city: string): Promise<CityWeather> {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (!apiKey) {
    throw new AppError(500, "OPENWEATHER_API_KEY is not configured");
  }

  try {
    const [currentResponse, forecastResponse] = await Promise.all([
      axios.get<OpenWeatherCurrentResponse>("https://api.openweathermap.org/data/2.5/weather", {
        params: { q: city, appid: apiKey, units: "metric" }
      }),
      axios.get<OpenWeatherForecastResponse>("https://api.openweathermap.org/data/2.5/forecast", {
        params: { q: city, appid: apiKey, units: "metric" }
      })
    ]);

    const forecast = summarizeOpenWeatherForecast(forecastResponse.data);
    const { forecastMin, forecastMax } = getForecastBounds(forecast);

    return {
      city: currentResponse.data.name || forecastResponse.data.city.name || city,
      provider: "openweathermap",
      currentTemp: round(currentResponse.data.main.temp),
      forecast,
      forecastMin,
      forecastMax,
      fetchedAt: new Date()
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      throw new AppError(404, `City not found: ${city}`);
    }

    throw error;
  }
}

async function fetchFromWeatherApi(city: string): Promise<CityWeather> {
  const apiKey = process.env.WEATHERAPI_KEY;

  if (!apiKey) {
    throw new AppError(500, "WEATHERAPI_KEY is not configured");
  }

  try {
    const response = await axios.get<WeatherApiResponse>("https://api.weatherapi.com/v1/forecast.json", {
      params: { key: apiKey, q: city, days: 5, aqi: "no", alerts: "no" }
    });

    const forecast = response.data.forecast.forecastday.map((day) => ({
      date: day.date,
      minTemp: round(day.day.mintemp_c),
      maxTemp: round(day.day.maxtemp_c)
    }));
    const { forecastMin, forecastMax } = getForecastBounds(forecast);

    return {
      city: response.data.location.name || city,
      provider: "weatherapi",
      currentTemp: round(response.data.current.temp_c),
      forecast,
      forecastMin,
      forecastMax,
      fetchedAt: new Date()
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      throw new AppError(404, `City not found: ${city}`);
    }

    throw error;
  }
}

async function fetchWeather(city: string): Promise<CityWeather> {
  const errors: string[] = [];

  if (process.env.OPENWEATHER_API_KEY) {
    try {
      return await fetchFromOpenWeather(city);
    } catch (error) {
      if (error instanceof AppError && error.statusCode === 404) {
        throw error;
      }

      errors.push(error instanceof Error ? error.message : "OpenWeatherMap failed");
    }
  }

  if (process.env.WEATHERAPI_KEY) {
    try {
      return await fetchFromWeatherApi(city);
    } catch (error) {
      if (error instanceof AppError && error.statusCode === 404) {
        throw error;
      }

      errors.push(error instanceof Error ? error.message : "WeatherAPI failed");
    }
  }

  const message =
    errors.length > 0
      ? `Unable to fetch weather for ${city}: ${errors.join("; ")}`
      : "Configure OPENWEATHER_API_KEY or WEATHERAPI_KEY";

  throw new AppError(502, message);
}

async function getWeather(city: string): Promise<CityWeather> {
  const ttlMinutes = Number(process.env.WEATHER_CACHE_TTL_MINUTES || 10);
  const cutoff = new Date(Date.now() - ttlMinutes * 60 * 1000);

  const cached = await CityWeatherCacheModel.findOne({
    where: {
      city,
      fetchedAt: {
        [Op.gte]: cutoff
      }
    }
  });

  if (cached) {
    return mapWeatherCache(cached);
  }

  const weather = await fetchWeather(city);

  await CityWeatherCacheModel.upsert({
    city: weather.city,
    provider: weather.provider,
    currentTemp: weather.currentTemp,
    forecastMin: weather.forecastMin,
    forecastMax: weather.forecastMax,
    forecastJson: weather.forecast,
    fetchedAt: new Date()
  });

  return weather;
}

async function saveCitiesAnalytics(cities: string[], threshold: number, analytics: CitiesAnalytics): Promise<void> {
  await AnalyticsRequestModel.create({
    cities,
    threshold,
    averageTemperature: analytics.averageTemperature,
    highestCity: analytics.highestTemperature.city,
    highestTemp: analytics.highestTemperature.temp,
    lowestCity: analytics.lowestTemperature.city,
    lowestTemp: analytics.lowestTemperature.temp,
    hotCities: analytics.hotCities
  });
}

export async function getCitiesAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cities = parseCities(req.body.cities);
    const threshold =
      typeof req.body.threshold === "number"
        ? req.body.threshold
        : Number(process.env.HOT_TEMPERATURE_THRESHOLD || 35);

    const weatherList = await Promise.all(cities.map((city) => getWeather(city)));
    const sortedByTemp = [...weatherList].sort((a, b) => a.currentTemp - b.currentTemp);
    const total = weatherList.reduce((sum, weather) => sum + weather.currentTemp, 0);
    const lowestWeather = sortedByTemp[0];
    const highestWeather = sortedByTemp[sortedByTemp.length - 1];
    const highestTemp = round(highestWeather.currentTemp);

    const analytics: CitiesAnalytics = {
      averageTemperature: round(total / weatherList.length),
      highestTemperature: {
        city: highestWeather.city,
        temp: highestTemp
      },
      lowestTemperature: {
        city: lowestWeather.city,
        temp: round(lowestWeather.currentTemp)
      },
      hotCities: weatherList.filter((weather) => round(weather.currentTemp) === highestTemp).map((weather) => weather.city)
    };

    await saveCitiesAnalytics(cities, threshold, analytics);

    res.status(201).json(analytics);
  } catch (error) {
    next(error);
  }
}

export async function getCityAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const param = req.params.name;
    const city = typeof param === "string" ? param.trim() : "";

    if (!city) {
      throw new AppError(400, "city name is required");
    }

    const threshold = Number(req.query.threshold || process.env.HOT_TEMPERATURE_THRESHOLD || 35);
    const weather = await getWeather(city);
    const highestForecastDay = getHighestForecastDay(weather.forecast);
    const warning =
      highestForecastDay.maxTemp > threshold
        ? `High temperature alert on ${highestForecastDay.date} with ${round(highestForecastDay.maxTemp)}C`
        : null;

    const analytics: CityAnalytics = {
      city: weather.city,
      currentTemperature: round(weather.currentTemp),
      forecast: {
        nextFiveDays: weather.forecast,
        minTemperature: round(weather.forecastMin),
        maxTemperature: round(weather.forecastMax)
      },
      warning
    };

    res.status(200).json(analytics);
  } catch (error) {
    next(error);
  }
}
