// Shared filter, sort and URL-parameter helpers for the Buy Cars page.
// Used on the server (initial render of /buy-cars) and in the browser (CarBrowser),
// so the server-rendered grid and the hydrated grid always agree.

import {
  budgetRanges,
  fuelOptions,
  transmissionOptions,
  vehicleBrands,
  vehicleLocations,
  vehicleYears,
  vehicles,
  type Vehicle,
} from "../data/vehicles";

export const PAGE_SIZE = 6;

export const SORTS = [
  { value: "newest", label: "Year: newest first" },
  { value: "oldest", label: "Year: oldest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "km-asc", label: "Kilometres: lowest first" },
] as const;

export type SortValue = (typeof SORTS)[number]["value"];

export type Filters = {
  q: string;
  brand: string;
  budget: string;
  year: string;
  fuel: string;
  transmission: string;
  location: string;
};

export const emptyFilters: Filters = { q: "", brand: "", budget: "", year: "", fuel: "", transmission: "", location: "" };

export type ParamSource = { get(key: string): string | null };

export function readFilters(params: ParamSource): Filters {
  const pick = (key: string, allowed: string[]) => {
    const value = params.get(key) ?? "";
    return allowed.includes(value) ? value : "";
  };
  return {
    q: (params.get("q") ?? "").slice(0, 80),
    brand: pick("brand", vehicleBrands),
    budget: pick(
      "budget",
      budgetRanges.map((range) => range.value),
    ),
    year: pick(
      "year",
      vehicleYears.map(String),
    ),
    fuel: pick("fuel", fuelOptions),
    transmission: pick("transmission", transmissionOptions),
    location: pick("location", vehicleLocations),
  };
}

export function readSort(params: ParamSource): SortValue {
  const value = params.get("sort");
  return SORTS.some((option) => option.value === value) ? (value as SortValue) : "newest";
}

export function filterAndSortVehicles(filters: Filters, sort: SortValue, source: Vehicle[] = vehicles): Vehicle[] {
  const query = filters.q.trim().toLowerCase();
  const range = budgetRanges.find((item) => item.value === filters.budget);

  const matched = source.filter((vehicle) => {
    if (filters.brand && vehicle.brand !== filters.brand) return false;
    if (range && (vehicle.price < range.min || (range.max !== null && vehicle.price > range.max))) return false;
    if (filters.year && String(vehicle.year) !== filters.year) return false;
    if (filters.fuel && vehicle.fuel !== filters.fuel) return false;
    if (filters.transmission && vehicle.transmission !== filters.transmission) return false;
    if (filters.location && `${vehicle.location.city}, ${vehicle.location.state}` !== filters.location) return false;
    if (query) {
      const haystack = [
        vehicle.brand,
        vehicle.model,
        vehicle.variant,
        vehicle.bodyType,
        vehicle.fuel,
        vehicle.transmission,
        vehicle.location.city,
        vehicle.location.state,
        String(vehicle.year),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const compare = (a: Vehicle, b: Vehicle): number => {
    switch (sort) {
      case "oldest":
        return a.year - b.year || a.price - b.price;
      case "price-asc":
        return a.price - b.price;
      case "price-desc":
        return b.price - a.price;
      case "km-asc":
        return a.km - b.km;
      case "newest":
      default:
        return b.year - a.year || a.price - b.price;
    }
  };

  return [...matched].sort(compare);
}

export function hasActiveFilters(filters: Filters, sort: SortValue): boolean {
  return (Object.keys(emptyFilters) as (keyof Filters)[]).some((key) => filters[key].trim() !== "") || sort !== "newest";
}

/** Builds the query string (with leading "?") for the current filters and sort. */
export function filterQuery(filters: Filters, sort: SortValue): string {
  const params = new URLSearchParams();
  (Object.keys(emptyFilters) as (keyof Filters)[]).forEach((key) => {
    const value = filters[key].trim();
    if (value) params.set(key, value);
  });
  if (sort !== "newest") params.set("sort", sort);
  const query = params.toString();
  return query ? `?${query}` : "";
}
