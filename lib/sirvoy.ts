/** Public id of the park's Sirvoy booking engine, part of every page that embeds it. */
export const SIRVOY_FORM_ID = "988844e5a21c2744";

/** Window event a "Pasirinkti" button sends to open the booking dialog. */
export const SIRVOY_CHOOSE_EVENT = "sirvoy:choose";

/** Sirvoy's room type ids (`data-category`), by our stay type id. A type missing here opens Sirvoy with all rooms. */
export const SIRVOY_CATEGORY: Partial<Record<string, string>> = { "namelis-2": "11064", "namelis-4": "11065" };

/** The most guests Sirvoy's own search offers. */
export const SIRVOY_MAX_GUESTS = 10;
