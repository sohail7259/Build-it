import type { WeatherState } from '../../shared/types/station';

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const STALE_MS = 20 * 60 * 1000; // 20 minutes

export class OpenMeteoService {
  private cache: WeatherState | null = null;
  private lastFetchMs = 0;

  public async fetchBengaluruWeather(
    lat = 12.9716,
    lon = 77.5946,
    timeZone = 'Asia/Kolkata',
    locationName = 'Bengaluru, Karnataka, India'
  ): Promise<WeatherState> {
    const nowMs = Date.now();
    if (this.cache && nowMs - this.lastFetchMs < CACHE_TTL_MS) {
      return this.cache;
    }

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,cloud_cover,wind_speed_10m,shortwave_radiation,is_day` +
      `&hourly=temperature_2m,cloud_cover,shortwave_radiation` +
      `&daily=sunrise,sunset&timezone=${encodeURIComponent(timeZone)}&forecast_days=1`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        current?: {
          temperature_2m?: number;
          cloud_cover?: number;
          wind_speed_10m?: number;
          shortwave_radiation?: number;
          is_day?: number;
          time?: string;
        };
        daily?: {
          sunrise?: string[];
          sunset?: string[];
        };
        hourly?: {
          time?: string[];
          temperature_2m?: number[];
          cloud_cover?: number[];
          shortwave_radiation?: number[];
        };
      };

      const cur = data.current ?? {};
      const cloudCover = cur.cloud_cover ?? 20;
      const irradiance = Math.max(0, cur.shortwave_radiation ?? 0);
      const isDay = (cur.is_day ?? 1) === 1;

      const hourlyForecast = (data.hourly?.time ?? []).slice(0, 24).map((t, idx) => ({
        timeIso: t,
        temperatureC: data.hourly?.temperature_2m?.[idx] ?? 26,
        cloudCoverPercent: data.hourly?.cloud_cover?.[idx] ?? 20,
        irradianceWm2: Math.max(0, data.hourly?.shortwave_radiation?.[idx] ?? 0),
      }));

      const weather: WeatherState = {
        source: 'LIVE EXTERNAL',
        location: locationName,
        temperatureC: cur.temperature_2m ?? 28,
        cloudCoverPercent: cloudCover,
        irradianceWm2: irradiance,
        windSpeedKmh: cur.wind_speed_10m ?? 10,
        condition:
          !isDay
            ? 'Clear Night'
            : cloudCover > 75
            ? 'Overcast'
            : cloudCover > 35
            ? 'Partly Cloudy'
            : 'Clear Sky',
        sunriseIso: data.daily?.sunrise?.[0] ?? new Date().toISOString(),
        sunsetIso: data.daily?.sunset?.[0] ?? new Date().toISOString(),
        fetchedAtIso: cur.time ?? new Date().toISOString(),
        isDaylight: isDay,
        hourlyForecast,
      };

      this.cache = weather;
      this.lastFetchMs = nowMs;
      return weather;
    } catch {
      if (this.cache) {
        const isStale = nowMs - this.lastFetchMs > STALE_MS;
        return {
          ...this.cache,
          source: isStale ? 'STALE' : this.cache.source,
        };
      }
      return {
        source: 'UNAVAILABLE',
        location: locationName,
        temperatureC: 28.5,
        cloudCoverPercent: 15,
        irradianceWm2: 800,
        windSpeedKmh: 9.5,
        condition: 'Offline Demonstration Fallback',
        sunriseIso: new Date().toISOString(),
        sunsetIso: new Date().toISOString(),
        fetchedAtIso: new Date().toISOString(),
        isDaylight: true,
        hourlyForecast: [],
      };
    }
  }
}
