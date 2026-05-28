export interface DailyForecast {
  date: string;
  minTemp: number;
  maxTemp: number;
}

export interface CityWeather {
  city: string;
  provider: string;
  currentTemp: number;
  forecast: DailyForecast[];
  forecastMin: number;
  forecastMax: number;
  fetchedAt: Date;
}

export interface CitiesAnalytics {
  averageTemperature: number;
  highestTemperature: {
    city: string;
    temp: number;
  };
  lowestTemperature: {
    city: string;
    temp: number;
  };
  hotCities: string[];
}

export interface CityAnalytics {
  city: string;
  currentTemperature: number;
  forecast: {
    nextFiveDays: DailyForecast[];
    minTemperature: number;
    maxTemperature: number;
  };
  warning: string | null;
}
