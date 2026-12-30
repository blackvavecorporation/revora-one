"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  budgetRanges,
  fuelOptions,
  transmissionOptions,
  vehicleBrands,
  vehicleLocations,
} from "@/data/vehicles";
import { IconSearch } from "./Icons";
import { Field } from "./forms/Field";

type Values = {
  brand: string;
  model: string;
  budget: string;
  fuel: string;
  transmission: string;
  location: string;
};

const initialValues: Values = { brand: "", model: "", budget: "", fuel: "", transmission: "", location: "" };

export function VehicleSearchForm() {
  const router = useRouter();
  const [values, setValues] = useState<Values>(initialValues);

  const update =
    (key: keyof Values) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = event.target;
      setValues((previous) => ({ ...previous, [key]: value }));
    };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (values.brand) params.set("brand", values.brand);
    if (values.model.trim()) params.set("q", values.model.trim());
    if (values.budget) params.set("budget", values.budget);
    if (values.fuel) params.set("fuel", values.fuel);
    if (values.transmission) params.set("transmission", values.transmission);
    if (values.location) params.set("location", values.location);
    const query = params.toString();
    router.push(`/buy-cars${query ? `?${query}` : ""}`);
  };

  return (
    <form className="search-panel" role="search" aria-label="Search pre-owned cars" onSubmit={onSubmit}>
      <div className="search-panel__head">
        <p className="search-panel__title">Find a car that fits your budget</p>
        <p className="search-panel__hint">Demonstration inventory · sample data</p>
      </div>

      <div className="form-grid">
        <Field id="search-brand" label="Brand">
          <select id="search-brand" className="select" value={values.brand} onChange={update("brand")}>
            <option value="">All brands</option>
            {vehicleBrands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </Field>

        <Field id="search-model" label="Model">
          <input
            id="search-model"
            className="input"
            type="text"
            placeholder="e.g. Baleno, 5 Series"
            value={values.model}
            onChange={update("model")}
            autoComplete="off"
          />
        </Field>

        <Field id="search-budget" label="Budget">
          <select id="search-budget" className="select" value={values.budget} onChange={update("budget")}>
            <option value="">Any budget</option>
            {budgetRanges.map((range) => (
              <option key={range.value} value={range.value}>
                {range.label}
              </option>
            ))}
          </select>
        </Field>

        <Field id="search-fuel" label="Fuel Type">
          <select id="search-fuel" className="select" value={values.fuel} onChange={update("fuel")}>
            <option value="">Any fuel type</option>
            {fuelOptions.map((fuel) => (
              <option key={fuel} value={fuel}>
                {fuel}
              </option>
            ))}
          </select>
        </Field>

        <Field id="search-transmission" label="Transmission">
          <select
            id="search-transmission"
            className="select"
            value={values.transmission}
            onChange={update("transmission")}
          >
            <option value="">Any transmission</option>
            {transmissionOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>

        <Field id="search-location" label="Location">
          <select id="search-location" className="select" value={values.location} onChange={update("location")}>
            <option value="">All locations</option>
            {vehicleLocations.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="search-actions">
        <button type="submit" className="btn btn--primary">
          <IconSearch width={18} height={18} /> Search Cars
        </button>
        <p>Sample listings only — not real inventory.</p>
      </div>
    </form>
  );
}
