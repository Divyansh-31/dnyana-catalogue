import { publicDb } from "./supabase";
import type { Category, Item, JewelleryAvailability } from "../types";

const LIKES_KEY = "dnyana_catalogue_likes_v1";

const VALID_CATEGORIES = new Set<Category>(["salon", "makeup", "jewellery"]);
const VALID_AVAILABILITY = new Set<JewelleryAvailability>(["buy", "rent"]);

export interface ItemRow {
  id: string;
  category: string;
  name: string;
  description: string | null;
  price: number;
  images: string[] | null;
  tags: string[] | null;
  duration_mins: number | null;
  availability: string[] | null;
  sort_order: number;
  archived: boolean;
  created_at: string;
}

export function dedupeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function mapRowToItem(row: ItemRow): Item {
  const category: Category = VALID_CATEGORIES.has(row.category as Category)
    ? (row.category as Category)
    : "salon";

  const item: Item = {
    id: row.id,
    category,
    name: row.name,
    description: row.description ?? "",
    price: Number(row.price) || 0,
    images: Array.isArray(row.images) ? row.images.filter(Boolean) : [],
    tags: Array.isArray(row.tags) ? dedupeTags(row.tags) : [],
    archived: Boolean(row.archived),
    createdAt: row.created_at,
    order: Number.isFinite(row.sort_order) ? row.sort_order : 0,
  };

  if (
    (category === "salon" || category === "makeup") &&
    row.duration_mins !== null &&
    row.duration_mins !== undefined
  ) {
    item.durationMins = row.duration_mins;
  }

  if (category === "jewellery" && Array.isArray(row.availability)) {
    const valid = row.availability.filter((entry): entry is JewelleryAvailability =>
      VALID_AVAILABILITY.has(entry as JewelleryAvailability),
    );
    if (valid.length > 0) {
      item.availability = Array.from(new Set(valid));
    }
  }

  return item;
}

export async function getItems(category?: Category): Promise<Item[]> {
  const { data, error } = await publicDb
    .from("items")
    .select("*")
    .eq("archived", false)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message || "Failed to load catalogue items.");
  }

  const mapped = ((data ?? []) as ItemRow[]).map(mapRowToItem);
  if (!category) return mapped;
  return mapped.filter((item) => item.category === category);
}

export function getLikes(): string[] {
  try {
    const raw = window.localStorage.getItem(LIKES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is string => typeof id === "string" && id.length > 0,
    );
  } catch {
    return [];
  }
}

export function toggleLike(id: string): string[] {
  const likes = getLikes();
  const exists = likes.includes(id);
  const next = exists ? likes.filter((entry) => entry !== id) : [...likes, id];
  try {
    window.localStorage.setItem(LIKES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors in private browsing or full quota.
  }
  window.dispatchEvent(new CustomEvent("dnyana:likes-updated"));
  return next;
}

export function pruneLikes(validIds: Set<string>): string[] {
  const likes = getLikes();
  const pruned = likes.filter((id) => validIds.has(id));
  if (pruned.length !== likes.length) {
    try {
      window.localStorage.setItem(LIKES_KEY, JSON.stringify(pruned));
    } catch {
      // Ignore storage write errors.
    }
    window.dispatchEvent(new CustomEvent("dnyana:likes-updated"));
  }
  return pruned;
}
