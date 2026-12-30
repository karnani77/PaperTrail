
import { Service, Stage } from "@prisma/client";
import { TODAY, SERVICE_TARGETS } from "./config";

export type DeadlineStatus =
  | "LATE"
  | "AT_RISK"
  | "ON_TRACK"
  | "COMPLETED";

export function dateOnly(date: Date | string): Date {
  const value = new Date(date);

  value.setUTCHours(0, 0, 0, 0);

  return value;
}

export function isWorkingDay(date: Date): boolean {
  const day = date.getUTCDay();

  return day !== 0 && day !== 6;
}

export function addWorkingDays(
  start: Date | string,
  days: number
): Date {
  const date = dateOnly(start);
  let count = 0;

  while (count < days) {
    date.setUTCDate(date.getUTCDate() + 1);

    if (isWorkingDay(date)) {
      count++;
    }
  }

  return date;
}

export function getDueDate(
  receivedOn: Date | string,
  service: Service
): Date {
  return addWorkingDays(
    receivedOn,
    SERVICE_TARGETS[service]
  );
}

export function getDeadlineStatus(
  dueDate: Date | string,
  stage: Stage,
  today: Date | string = TODAY
): DeadlineStatus {
  const due = dateOnly(dueDate);
  const current = dateOnly(today);

  if (stage === "DELIVERED") {
    return "COMPLETED";
  }

  if (due < current) {
    return "LATE";
  }

  const riskLimit = addWorkingDays(current, 2);

  if (due <= riskLimit) {
    return "AT_RISK";
  }

  return "ON_TRACK";
}

export function formatDate(date: Date | string): string {
  return dateOnly(date).toISOString().split("T")[0];
}
export function getWorkingDaysDifference(
  from: string | Date,
  to: string | Date
): number {
  const start = dateOnly(from);
  const end = dateOnly(to);

  if (start > end) {
    return -getWorkingDaysDifference(to, from);
  }

  let count = 0;
  const current = new Date(start);

  while (current < end) {
    current.setUTCDate(current.getUTCDate() + 1);

    if (isWorkingDay(current)) {
      count++;
    }
  }

  return count;
}

export function getDeadlineLabel(
  dueDate: string,
  stage: string,
  today = TODAY
): string {
  if (stage === "DELIVERED") {
    return "Completed";
  }

  const days = getWorkingDaysDifference(today, dueDate);

  if (dateOnly(dueDate) < dateOnly(today)) {
    const overdue = Math.abs(days);

    if (overdue === 0) return "Past due";

    return `${overdue} working day${overdue === 1 ? "" : "s"} overdue`;
  }

  if (dateOnly(dueDate).getTime() === dateOnly(today).getTime()) {
    return "Due today";
  }

  return `${days} working day${days === 1 ? "" : "s"} left`;
}