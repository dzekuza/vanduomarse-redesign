import { CalendarBlankIcon } from "@phosphor-icons/react";
import { use, type ComponentProps, type ReactNode } from "react";
import { BookingDateDropdown, BookingDateDropdownContext } from "./booking-date-dropdown";
import { DatePicker } from "./date-picker";

type BookingDatePickerProps = Pick<ComponentProps<typeof DatePicker>, "days" | "selected" | "dayDetails" | "onSelect" | "range"> & {
  disabled: boolean;
  /** Wide day cells (full-width pages). Narrow booking panels pass false so more days fit in view. */
  wide?: boolean;
  /** Only the month calendar, no "Juosta / Kalendorius" switch. */
  calendarOnly?: boolean;
  /** Which view opens first when the switch is shown. */
  initialView?: ComponentProps<typeof DatePicker>["initialView"];
  /** Heading beside the calendar; "Datos" for an arrival–departure range, "Data" otherwise. */
  label?: string;
  /** Under the calendar (e.g. "Pasirink išvykimo datą" while a stay's departure is being picked). */
  footer?: ReactNode;
  /** Under the heading, above the calendar (the stay's "Atvykimas / Išvykimas" boxes). */
  intro?: ReactNode;
};

/** The always-visible date step of a booking panel: the same month calendar for the sauna, quads and cabins. */
export function BookingDatePicker({ disabled, wide = true, calendarOnly, initialView, label, footer, intro, ...props }: BookingDatePickerProps) {
  const heading = label ?? (props.range ? "Datos" : "Data");
  // The preview pages show one date field with the calendar in a popover (the cabin booking's look).
  const dropdown = use(BookingDateDropdownContext);
  if (dropdown && !props.range) {
    return <BookingDateDropdown disabled={disabled} days={props.days} selected={props.selected} dayDetails={props.dayDetails} onSelect={props.onSelect} />;
  }
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 disabled:opacity-50">
      <legend className="sr-only">{heading}</legend>
      <DatePicker
        compact
        wideStrip={wide}
        calendarOnly={calendarOnly}
        initialView={initialView}
        label={(
          <>
            <span aria-hidden className="flex items-center gap-2 text-sm font-bold"><CalendarBlankIcon size={18} /> {heading}</span>
            {intro ? <div className="w-full">{intro}</div> : null}
          </>
        )}
        {...props}
      />
      {footer}
    </fieldset>
  );
}
