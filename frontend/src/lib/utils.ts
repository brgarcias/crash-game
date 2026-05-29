import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCents(cents: string | number | bigint): string {
  const n = Number(cents);
  return `$${(n / 100).toFixed(2)}`;
}

export function formatMultiplier(x: number): string {
  return `${x.toFixed(2)}x`;
}
