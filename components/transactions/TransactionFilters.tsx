"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Calendar as CalIcon, Search, X } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface FiltersState {
  search: string;
  label: string;
  dateRange: DateRange | undefined;
}

interface TransactionFiltersProps {
  labels: string[];
  onChange: (filters: FiltersState) => void;
}

export function TransactionFilters({ labels, onChange }: TransactionFiltersProps) {
  const [search, setSearch] = useState("");
  const [label, setLabel] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  const emit = (s = search, l = label, d = dateRange) =>
    onChange({ search: s, label: l === "all" ? "" : l, dateRange: d });

  const reset = () => {
    setSearch("");
    setLabel("all");
    setDateRange(undefined);
    onChange({ search: "", label: "", dateRange: undefined });
  };

  const hasFilters = search || label !== "all" || dateRange;

  return (
    <div className="flex flex-wrap gap-2 items-center">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search payee, UTR..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            emit(e.target.value);
          }}
          className="pl-8 w-[26rem]"
        />
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <CalIcon className="h-3.5 w-3.5" />
            {dateRange?.from
              ? dateRange.to
                ? `${format(dateRange.from, "MMM d")} – ${format(dateRange.to, "MMM d")}`
                : format(dateRange.from, "MMM d")
              : "Date range"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            selected={dateRange}
            onSelect={(range) => {
              setDateRange(range);
              emit(undefined, undefined, range);
            }}
            numberOfMonths={2}
          />
        </PopoverContent>
      </Popover>

      <Select
        value={label}
        onValueChange={(v) => {
          setLabel(v);
          emit(undefined, v);
        }}
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="All labels" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All labels</SelectItem>
          {labels.map((l) => (
            <SelectItem key={l} value={l}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={reset}>
          <X className="h-3.5 w-3.5 mr-1" />
          Clear
        </Button>
      )}
    </div>
  );
}
