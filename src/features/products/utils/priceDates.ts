/** Formats a date as the `YYYY-MM-DD` value a date input expects. */
export function getLocalDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Turns a date input value into an ISO timestamp at the current time of day. */
export function getRecordedAt(dateValue: string): string {
  const selectedDate = new Date(`${dateValue}T12:00:00`);
  const now = new Date();
  selectedDate.setHours(
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds(),
  );
  return selectedDate.toISOString();
}

/** Matches the backend's price format: up to 10 digits and 2 decimals. */
export const PRICE_PATTERN = /^\d{1,10}(?:\.\d{1,2})?$/;
