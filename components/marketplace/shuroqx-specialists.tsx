"use client";

import { useMemo, useState } from "react";
import { BadgeCheck } from "lucide-react";

import { FilterToolbar, type FilterChip, type FilterField } from "@/components/arc/filter-toolbar/filter-toolbar";
import { Rating } from "@/components/arc/rating/rating";
import {
  SortableDataTable,
  type DataColumn,
} from "@/components/arc/sortable-data-table/sortable-data-table";

export type ShuroqxSpecialist = {
  id: string;
  name: string;
  trade: string;
  speciality: string;
  rating: number;
  reviews: number;
  visitCharge: number;
  availability: string;
  verified: boolean;
};

export const shuroqxSpecialists: ShuroqxSpecialist[] = [
  {
    id: "ramesh",
    name: "Ramesh Iyer",
    trade: "Plumbing",
    speciality: "Leaks and pipe replacement",
    rating: 4.8,
    reviews: 214,
    visitCharge: 170,
    availability: "Today",
    verified: true,
  },
  {
    id: "farah",
    name: "Farah Qureshi",
    trade: "Electrical",
    speciality: "Wiring and consumer units",
    rating: 4.9,
    reviews: 168,
    visitCharge: 220,
    availability: "Today",
    verified: true,
  },
  {
    id: "sanjay",
    name: "Sanjay Patil",
    trade: "Appliance repair",
    speciality: "Washing machines and dryers",
    rating: 4.7,
    reviews: 132,
    visitCharge: 200,
    availability: "Tomorrow",
    verified: true,
  },
  {
    id: "meera",
    name: "Meera Nair",
    trade: "Cleaning",
    speciality: "Deep clean and move-out",
    rating: 4.8,
    reviews: 306,
    visitCharge: 450,
    availability: "Today",
    verified: true,
  },
  {
    id: "arjun",
    name: "Arjun Deshmukh",
    trade: "HVAC",
    speciality: "AC service and gas refill",
    rating: 4.6,
    reviews: 97,
    visitCharge: 260,
    availability: "Tomorrow",
    verified: true,
  },
  {
    id: "zeenat",
    name: "Zeenat Sheikh",
    trade: "Carpentry",
    speciality: "Furniture repair and fitting",
    rating: 4.5,
    reviews: 74,
    visitCharge: 190,
    availability: "This week",
    verified: false,
  },
  {
    id: "vikram",
    name: "Vikram Rao",
    trade: "Painting",
    speciality: "Interior touch-ups and finishes",
    rating: 4.7,
    reviews: 88,
    visitCharge: 240,
    availability: "This week",
    verified: true,
  },
  {
    id: "ananya",
    name: "Ananya Bose",
    trade: "Pest control",
    speciality: "Residential treatment plans",
    rating: 4.6,
    reviews: 61,
    visitCharge: 320,
    availability: "Tomorrow",
    verified: true,
  },
];

const fields: FilterField[] = [
  {
    id: "trade",
    label: "Trade",
    options: [
      { value: "Plumbing", label: "Plumbing" },
      { value: "Electrical", label: "Electrical" },
      { value: "Appliance repair", label: "Appliance repair" },
      { value: "Cleaning", label: "Cleaning" },
      { value: "HVAC", label: "HVAC" },
      { value: "Carpentry", label: "Carpentry" },
      { value: "Painting", label: "Painting" },
      { value: "Pest control", label: "Pest control" },
    ],
  },
];

export function ShuroqxSpecialists() {
  const [filters, setFilters] = useState<FilterChip[]>([]);

  const rows = useMemo(() => {
    const trade = filters.find((filter) => filter.id === "trade")?.value;
    if (!trade) return shuroqxSpecialists;
    return shuroqxSpecialists.filter((specialist) => specialist.trade === trade);
  }, [filters]);

  const columns: DataColumn<ShuroqxSpecialist>[] = [
    {
      key: "name",
      label: "Specialist",
      sortable: true,
      render: (_value, row) => (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          {row.name}
          {row.verified ? (
            <BadgeCheck size={15} strokeWidth={1.7} aria-label="Verified specialist" />
          ) : null}
        </span>
      ),
    },
    { key: "trade", label: "Trade", sortable: true },
    { key: "speciality", label: "Speciality" },
    {
      key: "rating",
      label: "Rating",
      sortable: true,
      render: (_value, row) => (
        <Rating
          label={`${row.name} rating`}
          value={row.rating}
          readOnly
          showValue={false}
          hideLabel
          size="sm"
          allowHalf
        />
      ),
    },
    { key: "reviews", label: "Reviews", sortable: true, numeric: true },
    {
      key: "visitCharge",
      label: "Visit",
      sortable: true,
      numeric: true,
      render: (value) => `₹${Number(value)}`,
    },
    { key: "availability", label: "Availability" },
  ];

  return (
    <div>
      <FilterToolbar
        label="Filters"
        filters={filters}
        onRemove={(id) => setFilters((current) => current.filter((filter) => filter.id !== id))}
        onClearAll={() => setFilters([])}
        addFilter={{
          fields,
          onAdd: (filter) =>
            setFilters((current) => [...current.filter((entry) => entry.id !== filter.id), filter]),
          label: "Filter by trade",
        }}
      />

      <SortableDataTable
        rows={rows}
        columns={columns}
        rowKey="id"
        caption="Verified specialists available on Shuroqx"
        emptyMessage="No specialists match that trade yet."
        defaultSort={{ key: "rating", direction: "desc" }}
      />
    </div>
  );
}
