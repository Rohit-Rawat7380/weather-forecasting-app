import React, { useEffect, useMemo, useState } from "react";

/**
 * Weather Forecasting App
 * - Public API: Open‑Meteo (no API key required)
 * - Features required by prompt:
 *   1) Uses a free public API (Open‑Meteo + Geocoding).
 *   2) Clear UI with Tailwind in a responsive grid layout.
 *   3) Displays 7 forecast items (meets 5–10 requirement).
 *   4) Graceful loading & error states.
 *   5) Bonus: pagination (3 per page), search, and °C/°F toggle.
 */

// --- utilities --------------------------------------------------------------
const WEATHER_CODE_MAP = {
  0: { label: "Clear sky", icon: "☀️" },
  1: { label: "Mainly clear", icon: "🌤️" },
  2: { label: "Partly cloudy", icon: "⛅" },
  3: { label: "Overcast", icon: "☁️" },
  45: { label: "Fog", icon: "🌫️" },
  48: { label: "Depositing rime fog", icon: "🌫️" },
  51: { label: "Light drizzle", icon: "🌦️" },
  53: { label: "Moderate drizzle", icon: "🌦️" },
  55: { label: "Dense drizzle", icon: "🌧️" },
  56: { label: "Light freezing drizzle", icon: "🌧️" },
  57: { label: "Dense freezing drizzle", icon: "🌧️" },
  61: { label: "Slight rain", icon: "🌧️" },
  63: { label: "Rain", icon: "🌧️" },
  65: { label: "Heavy rain", icon: "🌧️" },
  66: { label: "Light freezing rain", icon: "🌧️" },
  67: { label: "Heavy freezing rain", icon: "🌧️" },
  71: { label: "Slight snow fall", icon: "🌨️" },
  73: { label: "Snow fall", icon: "🌨️" },
  75: { label: "Heavy snow fall", icon: "❄️" },
  77: { label: "Snow grains", icon: "❄️" },
  80: { label: "Rain showers", icon: "🌦️" },
  81: { label: "Heavy rain showers", icon: "🌧️" },
  82: { label: "Violent rain showers", icon: "⛈️" },
  85: { label: "Snow showers", icon: "🌨️" },
  86: { label: "Heavy snow showers", icon: "❄️" },
  95: { label: "Thunderstorm", icon: "⛈️" },
  96: { label: "Thunderstorm w/ hail", icon: "⛈️" },
  99: { label: "Thunderstorm w/ heavy hail", icon: "⛈️" }
};

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function cToF(c) { return c * 9/5 + 32; }

// --- components -------------------------------------------------------------
function SearchBar({ onSearch, defaultCity }) {
  const [value, setValue] = useState(defaultCity ?? "");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xl mx-auto flex items-stretch gap-2">
      <input
        aria-label="City"
        placeholder="Search city: e.g., Prayagraj, Mumbai, Delhi"
        className="flex-1 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button type="submit" className="rounded-2xl bg-blue-600 px-5 py-3 font-medium text-white shadow hover:bg-blue-700 active:scale-[.98]">
        Search
      </button>
    </form>
  );
}

function UnitToggle({ unit, onToggle }) {
  return (
    <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
      <button
        onClick={() => unit !== "C" && onToggle("C")}
        className={`px-3 py-1 text-sm rounded-xl ${unit === "C" ? "bg-slate-900 text-white" : "text-slate-700"}`}
      >°C</button>
      <button
        onClick={() => unit !== "F" && onToggle("F")}
        className={`px-3 py-1 text-sm rounded-xl ${unit === "F" ? "bg-slate-900 text-white" : "text-slate-700"}`}
      >°F</button>
    </div>
  );
}

function ForecastCard({ day, unit }) {
  const code = WEATHER_CODE_MAP[day.weathercode] || { label: "Unknown", icon: "❔" };
  const tMax = unit === "C" ? day.temperature_2m_max : cToF(day.temperature_2m_max);
  const tMin = unit === "C" ? day.temperature_2m_min : cToF(day.temperature_2m_min);

  return (
    <div className="group rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 hover:shadow-md transition">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{formatDate(day.time)}</h3>
        <span className="text-2xl" aria-hidden>{code.icon}</span>
      </div>
      <div className="mt-2 text-slate-600 text-sm">{code.label}</div>
      <div className="mt-3 flex items-end gap-2">
        <div className="text-3xl font-bold">{Math.round(tMax)}°</div>
        <div className="text-sm text-slate-500">/ {Math.round(tMin)}°</div>
      </div>
      <div className="mt-2 text-xs text-slate-500">Precip: {day.precipitation_probability_max ?? 0}% · Wind: {Math.round(day.windspeed_10m_max ?? 0)} km/h</div>
    </div>
  );
}

function Pagination({ page, totalPages, onPrev, onNext }) {
  return (
    <div className="mt-4 flex items-center justify-center gap-3">
      <button
        onClick={onPrev}
        disabled={page === 1}
        className="rounded-xl border border-slate-200 px-3 py-1 text-sm text-slate-700 disabled:opacity-40"
      >Prev</button>
      <span className="text-sm text-slate-600">Page {page} / {totalPages}</span>
      <button
        onClick={onNext}
        disabled={page === totalPages}
        className="rounded-xl border border-slate-200 px-3 py-1 text-sm text-slate-700 disabled:opacity-40"
      >Next</button>
    </div>
  );
}

// --- main app ---------------------------------------------------------------
export default function App() {
  const [unit, setUnit] = useState("C");
  const [query, setQuery] = useState("New York");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [location, setLocation] = useState(null); // { name, country, lat, lon }
  const [daily, setDaily] = useState([]); // array of days

  // pagination (3 cards per page)
  const [page, setPage] = useState(1);
  const pageSize = 3;
  const totalPages = Math.max(1, Math.ceil(daily.length / pageSize));
  const pageSlice = useMemo(() => {
    const start = (page - 1) * pageSize;
    return daily.slice(start, start + pageSize);
  }, [daily, page]);

  async function searchCity(name) {
    setQuery(name);
    setPage(1);
    setError("");
    setLoading(true);
    try {
      // 1) Geocode the city
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`);
      if (!geoRes.ok) throw new Error("Geocoding failed");
      const geo = await geoRes.json();
      if (!geo.results || geo.results.length === 0) throw new Error("City not found");
      const g = geo.results[0];
      const loc = { name: g.name, country: g.country_code, lat: g.latitude, lon: g.longitude };
      setLocation(loc);

      // 2) Fetch 7-day forecast
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", loc.lat);
      url.searchParams.set("longitude", loc.lon);
      url.searchParams.set("timezone", "auto");
      url.searchParams.set("daily", [
        "weathercode",
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_probability_max",
        "windspeed_10m_max"
      ].join(","));

      const wxRes = await fetch(url.toString());
      if (!wxRes.ok) throw new Error("Forecast fetch failed");
      const wx = await wxRes.json();

      const days = (wx.daily?.time || []).map((time, i) => ({
        time,
        weathercode: wx.daily.weathercode?.[i],
        temperature_2m_max: wx.daily.temperature_2m_max?.[i],
        temperature_2m_min: wx.daily.temperature_2m_min?.[i],
        precipitation_probability_max: wx.daily.precipitation_probability_max?.[i],
        windspeed_10m_max: wx.daily.windspeed_10m_max?.[i]
      }));

      setDaily(days);
    } catch (e) {
      setError(e.message || "Something went wrong");
      setDaily([]);
      setLocation(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // initial search
    searchCity(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <h1 className="text-3xl font-bold tracking-tight">🌦️ Weather Forecast</h1>
          <div className="flex items-center gap-3">
            <UnitToggle unit={unit} onToggle={setUnit} />
          </div>
        </header>

        <div className="mt-6">
          <SearchBar onSearch={searchCity} defaultCity={query} />
        </div>

        {/* status row */}
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            {location ? (
              <span>Showing 7‑day forecast for <span className="font-semibold">{location.name}</span>{location.country ? `, ${location.country}` : ""}</span>
            ) : (
              <span>Type a city and press Search</span>
            )}
          </div>
          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-transparent" />
              Loading…
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            ❌ {error}
          </div>
        )}

        {/* grid */}
        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pageSlice.map((d) => (
            <ForecastCard key={d.time} day={d} unit={unit} />
          ))}
        </section>

        {/* empty state */}
        {!loading && !error && daily.length === 0 && (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
            No data yet. Try another city.
          </div>
        )}

        {/* pagination */}
        {daily.length > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
          />
        )}

      </div>
    </div>
  );
}
