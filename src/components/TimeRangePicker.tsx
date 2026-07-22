import { useState } from "react";
import { Calendar } from "lucide-react";
import Select from "./Select";

export type TimeRangeValue = "this-week" | "last-year" | "custom" | "all";

export interface TimeRangeFilterState {
  range: TimeRangeValue;
  start?: string;
  end?: string;
}

interface TimeRangePickerProps {
  onChange: (state: TimeRangeFilterState) => void;
  className?: string;
}

export default function TimeRangePicker({
  onChange,
  className = "",
}: TimeRangePickerProps) {
  const [range, setRange] = useState<TimeRangeValue>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const handleRangeChange = (val: TimeRangeValue) => {
    setRange(val);
    if (val !== "custom") {
      onChange({ range: val });
    } else {
      onChange({ range: val, start: startDate, end: endDate });
    }
  };

  const handleCustomDateChange = (start: string, end: string) => {
    setStartDate(start);
    setEndDate(end);
    onChange({ range: "custom", start, end });
  };

  const rangeOptions = [
    { value: "all", label: "All Time" },
    { value: "this-week", label: "This Week View" },
    { value: "last-year", label: "Last Year View" },
    { value: "custom", label: "Custom Time Range" },
  ];

  return (
    <div
      className={`flex flex-wrap items-center gap-3 bg-white p-3 rounded-lg border border-border-warm shadow-sm select-none ${className}`}
    >
      <div className="flex items-center gap-2 text-[10px] font-bold text-brand-teal uppercase tracking-wider">
        <Calendar className="w-4 h-4 text-brand-teal" />
        <span>Time Range:</span>
      </div>

      <div className="relative">
        <Select
          options={rangeOptions}
          value={range}
          onChange={(val) => handleRangeChange(val as TimeRangeValue)}
          className="min-w-[150px]"
        />
      </div>

      {range === "custom" && (
        <div className="flex items-center gap-2 animate-fade-in">
          <input
            type="date"
            value={startDate}
            onChange={(e) => handleCustomDateChange(e.target.value, endDate)}
            className="px-2.5 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
          />
          <span className="text-xs text-muted-gray">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => handleCustomDateChange(startDate, e.target.value)}
            className="px-2.5 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
          />
        </div>
      )}
    </div>
  );
}
