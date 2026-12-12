import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Later Tailwind classes win
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
