import { format, addHours, addDays, isBusinessDay, isBefore, isAfter } from "date-fns";
import { TICKET_NUMBER_PREFIX, BUSINESS_HOURS } from "./constants";

/**
 * Format a date to a readable string
 */
export function formatDate(date: Date | null | undefined, formatString: string = "MMM dd, yyyy HH:mm"): string {
  if (!date) return "";
  try {
    return format(new Date(date), formatString);
  } catch (error) {
    return "";
  }
}

/**
 * Format a date in a short format
 */
export function formatDateShort(date: Date | null | undefined): string {
  return formatDate(date, "MMM dd, yyyy");
}

/**
 * Format a date with time
 */
export function formatDateTime(date: Date | null | undefined): string {
  return formatDate(date, "MMM dd, yyyy HH:mm:ss");
}

/**
 * Generate a unique ticket number
 */
export function generateTicketNumber(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `${TICKET_NUMBER_PREFIX}-${timestamp}-${random}`;
}

/**
 * Slugify a string for URLs
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Capitalize first letter of a string
 */
export function capitalize(str: string): string {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Format bytes to human readable format
 */
export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

/**
 * Format percentage to string
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return (Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals)).toFixed(decimals) + "%";
}

/**
 * Calculate SLA due date based on priority and business hours
 */
export function calculateSLADueDate(
  startDate: Date,
  slaMinutes: number,
  businessHoursOnly: boolean = true
): Date {
  let current = new Date(startDate);
  let remainingMinutes = slaMinutes;

  if (!businessHoursOnly) {
    return addHours(current, slaMinutes / 60);
  }

  // Add time during business hours only
  while (remainingMinutes > 0) {
    const currentHour = current.getHours();
    const currentDay = current.getDay();

    // Check if we're in business hours (9-18) on a weekday
    const isInBusinessHours =
      currentHour >= BUSINESS_HOURS.START &&
      currentHour < BUSINESS_HOURS.END &&
      BUSINESS_HOURS.DAYS.includes(currentDay);

    if (isInBusinessHours) {
      // Calculate minutes until end of business day
      const minutesUntilEOD = (BUSINESS_HOURS.END - currentHour) * 60 - current.getMinutes();

      if (remainingMinutes <= minutesUntilEOD) {
        current = new Date(current.getTime() + remainingMinutes * 60000);
        remainingMinutes = 0;
      } else {
        remainingMinutes -= minutesUntilEOD;
        // Move to next business day at 9 AM
        current = addDays(current, 1);
        current.setHours(BUSINESS_HOURS.START, 0, 0, 0);

        // Skip weekends
        while (!BUSINESS_HOURS.DAYS.includes(current.getDay())) {
          current = addDays(current, 1);
        }
      }
    } else {
      // Move to next business day
      if (currentHour < BUSINESS_HOURS.START) {
        current.setHours(BUSINESS_HOURS.START, 0, 0, 0);
      } else {
        current = addDays(current, 1);
        current.setHours(BUSINESS_HOURS.START, 0, 0, 0);
      }

      // Skip weekends
      while (!BUSINESS_HOURS.DAYS.includes(current.getDay())) {
        current = addDays(current, 1);
      }
    }
  }

  return current;
}

/**
 * Check if SLA is breached
 */
export function isSLABreached(dueDate: Date, currentDate: Date = new Date()): boolean {
  return isAfter(currentDate, dueDate);
}

/**
 * Calculate time until SLA breach
 */
export function timeUntilSLABreach(dueDate: Date, currentDate: Date = new Date()): number {
  const diffMs = dueDate.getTime() - currentDate.getTime();
  return Math.max(0, Math.floor(diffMs / 60000)); // return minutes
}

/**
 * Format time remaining until SLA breach
 */
export function formatSLATimeRemaining(dueDate: Date, currentDate: Date = new Date()): string {
  const minutes = timeUntilSLABreach(dueDate, currentDate);

  if (minutes === 0) return "SLA Breached";

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number format (basic)
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\d\s\-\+\(\)]+$/.test(phone);
  return phoneRegex && phone.replace(/\D/g, "").length >= 10;
}

/**
 * Generate a random color (for UI purposes)
 */
export function generateColor(): string {
  const colors = [
    "#FF6B6B",
    "#4ECDC4",
    "#45B7D1",
    "#FFA07A",
    "#98D8C8",
    "#F7DC6F",
    "#BB8FCE",
    "#85C1E2"
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Hash a string (simple, not cryptographic)
 */
export function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16);
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, length: number = 50): string {
  if (text.length <= length) return text;
  return text.substring(0, length) + "...";
}

/**
 * Parse comma-separated tags
 */
export function parseTags(tagString: string): string[] {
  return tagString
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

/**
 * Check if a string is a valid UUID
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Deep clone an object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Check if object is empty
 */
export function isEmpty(obj: Record<string, any>): boolean {
  return Object.keys(obj).length === 0;
}

/**
 * Merge objects (shallow)
 */
export function mergeObjects<T extends Record<string, any>>(obj1: T, obj2: Partial<T>): T {
  return { ...obj1, ...obj2 };
}

/**
 * Format duration in seconds to readable string
 */
export function formatDuration(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0) parts.push(`${secs}s`);

  return parts.length > 0 ? parts.join(" ") : "0s";
}

/**
 * Check if object is valid JSON
 */
export function isValidJSON(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get initials from a name
 */
export function getInitials(firstName: string, lastName: string): string {
  return ((firstName?.[0] || "") + (lastName?.[0] || "")).toUpperCase();
}

/**
 * Generate a random string
 */
export function generateRandomString(length: number = 16): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Calculate percentage change
 */
export function percentageChange(oldValue: number, newValue: number): number {
  if (oldValue === 0) return newValue === 0 ? 0 : 100;
  return ((newValue - oldValue) / oldValue) * 100;
}

/**
 * Check if a date is today
 */
export function isToday(date: Date): boolean {
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

/**
 * Get the next business day
 */
export function getNextBusinessDay(date: Date = new Date()): Date {
  let nextDay = new Date(date);
  nextDay = addDays(nextDay, 1);

  while (!BUSINESS_HOURS.DAYS.includes(nextDay.getDay())) {
    nextDay = addDays(nextDay, 1);
  }

  return nextDay;
}
