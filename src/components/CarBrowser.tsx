"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  budgetRanges,
  fuelOptions,
  transmissionOptions,
  vehicleBrands,
  vehicleLocations,
  vehicleYears,
} from "@/data/vehicles";
import { siteConfig } from "@/data/site";
import {
  PAGE_SIZE,
  SORTS,
  emptyFilters,
  filterAndSortVehicles,
  filterQuery,
  hasActiveFilters,
  type Filters,
  type SortValue,
} from "@/lib/vehicle-filters";
import { VehicleCard } from "./VehicleCard";
import { Field } from "./forms/Field";
import { IconInfo } from "./Icons";

type CarBrowserProps = {
  /** Filters parsed from the URL on the server; the first render uses these values. */
  initialFilters: Filters;
  initialSort: SortValue;
};

export function CarBrowser({ initialFilters, initialSort }: CarBrowserProps) {
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [sort, setSort] = useState<SortValue>(initialSort);
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Reflect the current filters in the URL so the view can be shared or bookmarked.
  useEffect(() => {
    window.history.replaceState(null, "", `/buy-cars${filterQuery(filters, sort)}`);
  }, [filters, sort]);

  const updateFilter =
    (key: keyof Filters) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = event.target;
      setFilters((previous) => ({ ...previous, [key]: value }));
      setVisible(PAGE_SIZE);
    };

  const clearAll = () => {
    setFilters(emptyFilters);
    setSort("newest");
    setVisible(PAGE_SIZE);
  };

  const sorted = useMemo(() => filterAndSortVehicles(filters, sort), [filters, sort]);

  const shown = sorted.slice(0, visible);
  const hasFilters = hasActiveFilters(filters, sort);

  const selects: {
    key: keyof Filters;
    id: string;
    label: string;
    allLabel: string;
    options: { value: string; label: string }[];
  }[] = [
    {
      key: "brand",
      id: "filter-brand",
      label: "Brand",
      allLabel: "All brands",
      options: vehicleBrands.map((brand) => ({ value: brand, label: brand })),
    },
    {
      key: "budget",
      id: "filter-budget",
      label: "Budget",
      allLabel: "Any budget",
      options: budgetRanges.map((range) => ({ value: range.value, label: range.label })),
    },
    {
      key: "year",
      id: "filter-year",
      label: "Year",
      allLabel: "Any year",
      options: vehicleYears.map((year) => ({ value: String(year), label: String(year) })),
    },
    {
      key: "fuel",
      id: "filter-fuel",
      label: "Fuel",
      allLabel: "Any fuel",
      options: fuelOptions.map((fuel) => ({ value: fuel, label: fuel })),
    },
    {
      key: "transmission",
      id: "filter-transmission",
      label: "Transmission",
      allLabel: "Any transmission",
      options: transmissionOptions.map((item) => ({ value: item, label: item })),
    },
    {
      key: "location",
      id: "filter-location",
      label: "Location",
      allLabel: "All locations",
      options: vehicleLocations.map((location) => ({ value: location, label: location })),
    },
  ];

  return (
    <div>
      <form
        className="filter-panel"
        role="search"
        aria-label="Filter demonstration inventory"
        onSubmit={(event: FormEvent<HTMLFormElement>) => event.preventDefault()}
      >
        <div className="filter-panel__row">
          <Field id="filter-q" label="Search">
            <input
              id="filter-q"
              className="input"
              type="search"
              placeholder="Search by brand, model, body type or city"
              value={filters.q}
              onChange={updateFilter("q")}
            />
          </Field>
          <Field id="filter-sort" label="Sort by">
            <select
              id="filter-sort"
              className="select"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortValue);
                setVisible(PAGE_SIZE);
              }}
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="form-grid filter-grid">
          {selects.map((select) => (
            <Field key={select.key} id={select.id} label={select.label}>
              <select
                id={select.id}
                className="select"
                value={filters[select.key]}
                onChange={updateFilter(select.key)}
              >
                <option value="">{select.allLabel}</option>
                {select.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>

        <div className="filter-panel__foot">
          <p className="filter-panel__count" role="status" aria-live="polite">
            Showing <strong>{shown.length}</strong> of <strong>{sorted.length}</strong> matching demo{" "}
            {sorted.length === 1 ? "listing" : "listings"}
          </p>
          <button type="button" className="text-btn" onClick={clearAll} disabled={!hasFilters}>
            Clear all filters
          </button>
        </div>
      </form>

      <div className="notice browser-notice">
        <IconInfo />
        <p>
          <strong>Demonstration inventory.</strong> {siteConfig.demoNotice}
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="empty-state">
          <h2>No demo listings match these filters</h2>
          <p>
            Try a different brand, budget or location. The inventory shown on this page is sample data, so the choice
            is limited.
          </p>
          <button type="button" className="btn btn--dark" onClick={clearAll}>
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          {/* The visible heading for this block is the result count; this h2 keeps the heading order correct (h1 -> h2 -> h3 cards). */}
          <h2 className="sr-only">Demo vehicle listings</h2>
          <div className="car-grid">
            {shown.map((vehicle) => (
              <VehicleCard key={vehicle.slug} vehicle={vehicle} />
            ))}
          </div>

          {shown.length < sorted.length ? (
            <div className="load-more">
              <button type="button" className="btn btn--outline btn--lg" onClick={() => setVisible((value) => value + PAGE_SIZE)}>
                Load more cars
              </button>
              <p>
                Showing {shown.length} of {sorted.length} matching demo listings
              </p>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
