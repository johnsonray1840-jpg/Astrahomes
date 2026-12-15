'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SlidersHorizontal, Search, RotateCcw } from 'lucide-react';
import {
  PRICE_SEGMENTS,
  PROPERTY_CATEGORIES,
  PROPERTY_SUBCATEGORIES,
} from '@/lib/domain/constants';
import type { LocationRecord } from '@/types/domain';

export interface CurrentFilterState {
  q?: string;
  category?: string;
  subcategory?: string;
  location?: string;
  segment?: string;
  minPrice?: string;
  maxPrice?: string;
  bedrooms?: string;
  bathrooms?: string;
  sort?: string;
}

export function PropertyCatalogueFilters({
  locations,
  current,
  totalCount,
}: {
  locations: LocationRecord[];
  current: CurrentFilterState;
  totalCount: number;
}) {
  const [mobileFiltersExpanded, setMobileFiltersExpanded] = useState(false);

  const hasActiveFilters = Boolean(
    current.q ||
      current.category ||
      current.subcategory ||
      current.location ||
      current.segment ||
      current.minPrice ||
      current.maxPrice ||
      current.bedrooms ||
      current.bathrooms ||
      (current.sort && current.sort !== 'newest')
  );

  return (
    <search aria-label="Filter represented properties" className="bg-offwhite border border-stone p-5 sm:p-7">
      <form action="/properties" method="GET">
        <div className="flex flex-col md:flex-row md:items-end gap-4 pb-5 border-b border-stone/70">
          <div className="flex-1">
            <label
              htmlFor="filter-q"
              className="block eyebrow-label text-body-muted mb-2"
            >
              Search by Title, Neighbourhood or Reference
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="filter-q"
                name="q"
                type="search"
                defaultValue={current.q ?? ''}
                placeholder="e.g. Old Ikoyi, Detached Mansion, AH-PRP..."
                autoCorrect="off"
                spellCheck={false}
                className="w-full min-h-[48px] pl-10 pr-4 py-2.5 bg-ivory/60 border border-stone text-charcoal placeholder:text-muted"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersExpanded((v) => !v)}
              aria-expanded={mobileFiltersExpanded}
              aria-controls="catalogue-advanced-filters"
              className="md:hidden inline-flex items-center justify-center gap-2 min-h-[48px] px-4 border border-stone text-xs font-semibold tracking-[0.14em] uppercase text-charcoal"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>Filters</span>
            </button>

            <button
              type="submit"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 min-h-[48px] px-7 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors cursor-pointer"
            >
              <span>Apply Search</span>
            </button>
          </div>
        </div>

        <div
          id="catalogue-advanced-filters"
          className={`${mobileFiltersExpanded ? 'grid' : 'hidden md:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5`}
        >
          <div>
            <label htmlFor="filter-location" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
              Neighbourhood
            </label>
            <select
              id="filter-location"
              name="location"
              defaultValue={current.location ?? ''}
              className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal"
            >
              <option value="">All Lagos Locations (16)</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.slug}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
              Property Category
            </label>
            <select
              id="filter-category"
              name="category"
              defaultValue={current.category ?? ''}
              className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal"
            >
              <option value="">All Categories</option>
              {Object.entries(PROPERTY_CATEGORIES).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-subcategory" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
              Property Type
            </label>
            <select
              id="filter-subcategory"
              name="subcategory"
              defaultValue={current.subcategory ?? ''}
              className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal"
            >
              <option value="">All Property Types</option>
              {PROPERTY_SUBCATEGORIES.map((sub) => (
                <option key={sub.value} value={sub.value}>
                  {sub.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-segment" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
              Market Price Segment
            </label>
            <select
              id="filter-segment"
              name="segment"
              defaultValue={current.segment ?? ''}
              className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal"
            >
              <option value="">Any Price Segment</option>
              {PRICE_SEGMENTS.map((seg) => (
                <option key={seg.key} value={seg.key}>
                  {seg.label} ({seg.rangeLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
              Minimum Price (₦ NGN)
            </label>
            <input
              id="filter-min-price"
              name="minPrice"
              type="number"
              min="0"
              step="1000000"
              inputMode="numeric"
              defaultValue={current.minPrice ?? ''}
              placeholder="e.g. 80000000"
              className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal placeholder:text-muted"
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
              Maximum Price (₦ NGN)
            </label>
            <input
              id="filter-max-price"
              name="maxPrice"
              type="number"
              min="0"
              step="1000000"
              inputMode="numeric"
              defaultValue={current.maxPrice ?? ''}
              placeholder="e.g. 1000000000"
              className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal placeholder:text-muted"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="filter-bedrooms" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
                Min Beds
              </label>
              <select
                id="filter-bedrooms"
                name="bedrooms"
                defaultValue={current.bedrooms ?? ''}
                className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal"
              >
                <option value="">Any</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="5">5+</option>
                <option value="6">6+</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-bathrooms" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
                Min Baths
              </label>
              <select
                id="filter-bathrooms"
                name="bathrooms"
                defaultValue={current.bathrooms ?? ''}
                className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal"
              >
                <option value="">Any</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="5">5+</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold tracking-[0.1em] uppercase text-body-muted mb-1.5">
              Sort Order
            </label>
            <select
              id="filter-sort"
              name="sort"
              defaultValue={current.sort ?? 'newest'}
              className="w-full min-h-[48px] px-3 bg-ivory/50 border border-stone text-charcoal"
            >
              <option value="newest">Recently Published</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="price_asc">Price: Low to High</option>
            </select>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-stone/70 flex flex-wrap items-center justify-between gap-3 text-xs text-body-muted">
          <span>
            Showing <strong className="text-charcoal">{totalCount}</strong> verified{' '}
            {totalCount === 1 ? 'property' : 'properties'} available for sale
          </span>

          {hasActiveFilters && (
            <Link
              href="/properties"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase text-champagne-dark hover:text-charcoal"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear All Filters</span>
            </Link>
          )}
        </div>
      </form>
    </search>
  );
}
