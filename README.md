# Weather Analytics API

TypeScript + Express + Sequelize + MySQL API that fetches current weather and 5-day forecast data from OpenWeatherMap, with WeatherAPI as a fallback provider.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a MySQL database:

```sql
CREATE DATABASE weather_analytics;
```

3. Copy `.env.example` to `.env` and fill in your database settings plus at least one weather API key:

```env
OPENWEATHER_API_KEY=your_openweathermap_key
WEATHERAPI_KEY=your_weatherapi_key
```

4. Run the API:

```bash
npm run dev
```

The server uses Sequelize and creates the required MySQL tables on startup.

## Endpoints

### POST `/analytics/cities`

Request:

```json
{
  "cities": ["London", "New York", "Tokyo"],
  "threshold": 35
}
```

Response:

```json
{
  "averageTemperature": 24.5,
  "highestTemperature": { "city": "Tokyo", "temp": 30 },
  "lowestTemperature": { "city": "London", "temp": 18 },
  "hotCities": ["Tokyo"]
}
```

### GET `/analytics/city/:name`

Example:

```bash
curl http://localhost:3000/analytics/city/Tokyo
```

Response:

```json
{
  "city": "America",
  "currentTemperature": 28.21,
  "forecast": {
    "nextFiveDays": [
      {
        "date": "2026-05-28",
        "maxTemp": 34.46,
        "minTemp": 29.45
      },
      {
        "date": "2026-05-29",
        "maxTemp": 33.26,
        "minTemp": 23.77
      },
      {
        "date": "2026-05-30",
        "maxTemp": 36.91,
        "minTemp": 22.64
      },
      {
        "date": "2026-05-31",
        "maxTemp": 38.6,
        "minTemp": 22.14
      },
      {
        "date": "2026-06-01",
        "maxTemp": 37.49,
        "minTemp": 22.14
      }
    ],
    "minTemperature": 22.14,
    "maxTemperature": 38.6
  },
  "warning": "High temperature alert on 2026-05-31 with 38.6C"
}
```
