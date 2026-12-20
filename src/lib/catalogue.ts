import seedData from "../data/seed.json";
import type { Category, Item, JewelleryAvailability } from "../types";

export interface CatalogueStorage {
  getItems(category?: Category): Item[];
  saveItem(item: Item): Item[];
  deleteItem(id: string): Item[];
  reorderItems(orderedIds: string[], category?: Category): Item[];
  getLikes(): string[];
  toggleLike(id: string): string[];
  getTags(): string[];
  addTag(name: string): string[];
  renameTag(oldTag: string, newTag: string): { items: Item[]; tags: string[] };
  deleteTag(tag: string): { items: Item[]; tags: string[] };
}

const ITEMS_KEY = "dnyana_catalogue_items_v1";
const LIKES_KEY = "dnyana_catalogue_likes_v1";
const TAGS_KEY = "dnyana_catalogue_tags_v1";

const VALID_CATEGORIES = new Set<Category>(["salon", "makeup", "jewellery"]);
const VALID_AVAILABILITY = new Set<JewelleryAvailability>(["buy", "rent"]);

function dedupeTags(tags: string[]): string[] {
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

function sortTags(tags: string[]): string[] {
  return dedupeTags(tags).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

function normalizeItem(raw: unknown, fallbackOrder: number): Item | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;

  if (
    typeof record.id !== "string" ||
    !record.id.trim() ||
    typeof record.category !== "string" ||
    !VALID_CATEGORIES.has(record.category as Category) ||
    typeof record.name !== "string" ||
    !record.name.trim() ||
    typeof record.description !== "string" ||
    typeof record.price !== "number" ||
    !Number.isFinite(record.price) ||
    !Array.isArray(record.images) ||
    !Array.isArray(record.tags)
  ) {
    return null;
  }

  const category = record.category as Category;
  const images = record.images.filter(
    (img): img is string => typeof img === "string" && img.trim().length > 0,
  );
  const tags = dedupeTags(
    record.tags.filter((tag): tag is string => typeof tag === "string"),
  );

  const item: Item = {
    id: record.id.trim(),
    category,
    name: record.name.trim(),
    description: record.description.trim(),
    price: record.price,
    images,
    tags,
    createdAt:
      typeof record.createdAt === "string" && record.createdAt.trim()
        ? record.createdAt
        : new Date().toISOString(),
    order:
      typeof record.order === "number" && Number.isFinite(record.order)
        ? record.order
        : fallbackOrder,
  };

  if (category === "salon" || category === "makeup") {
    if (
      typeof record.durationMins === "number" &&
      Number.isFinite(record.durationMins)
    ) {
      item.durationMins = record.durationMins;
    }
  } else if (category === "jewellery" && Array.isArray(record.availability)) {
    const availability = record.availability.filter(
      (entry): entry is JewelleryAvailability =>
        typeof entry === "string" &&
        VALID_AVAILABILITY.has(entry as JewelleryAvailability),
    );
    if (availability.length > 0) {
      item.availability = Array.from(new Set(availability));
    }
  }

  return item;
}

function getSeedItems(): Item[] {
  return (seedData as unknown[])
    .map((raw, index) => normalizeItem(raw, index + 1))
    .filter((item): item is Item => item !== null);
}

function sortItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

class LocalStorageCatalogue implements CatalogueStorage {
  private readAllItems(): Item[] {
    try {
      const raw = window.localStorage.getItem(ITEMS_KEY);
      if (raw === null) {
        const seeded = getSeedItems();
        this.writeAllItems(seeded);
        return seeded;
      }

      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        const seeded = getSeedItems();
        this.writeAllItems(seeded);
        return seeded;
      }

      const normalized = parsed
        .map((entry, index) => normalizeItem(entry, index + 1))
        .filter((item): item is Item => item !== null);

      return sortItems(normalized);
    } catch {
      return sortItems(getSeedItems());
    }
  }

  private writeAllItems(items: Item[]): void {
    window.localStorage.setItem(ITEMS_KEY, JSON.stringify(sortItems(items)));
    window.dispatchEvent(new CustomEvent("dnyana:items-updated"));
  }

  private readStoredTags(items: Item[]): string[] {
    const itemTags = items.flatMap((item) => item.tags);
    try {
      const raw = window.localStorage.getItem(TAGS_KEY);
      if (raw === null) {
        const initial = sortTags(itemTags);
        window.localStorage.setItem(TAGS_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        const initial = sortTags(itemTags);
        window.localStorage.setItem(TAGS_KEY, JSON.stringify(initial));
        return initial;
      }
      const stored = parsed.filter((t): t is string => typeof t === "string");
      return sortTags([...stored, ...itemTags]);
    } catch {
      return sortTags(itemTags);
    }
  }

  private writeStoredTags(tags: string[]): string[] {
    const sorted = sortTags(tags);
    window.localStorage.setItem(TAGS_KEY, JSON.stringify(sorted));
    window.dispatchEvent(new CustomEvent("dnyana:tags-updated"));
    return sorted;
  }

  getItems(category?: Category): Item[] {
    const items = this.readAllItems();
    if (!category) return items;
    return items.filter((item) => item.category === category);
  }

  saveItem(item: Item): Item[] {
    const items = this.readAllItems();
    const existingTags = this.readStoredTags(items);
    const canonicalByLower = new Map(
      existingTags.map((tag) => [tag.toLowerCase(), tag]),
    );

    const normalized = normalizeItem(item, items.length + 1);
    if (!normalized) {
      throw new Error("Invalid catalogue item payload.");
    }

    normalized.tags = dedupeTags(
      normalized.tags.map(
        (tag) => canonicalByLower.get(tag.toLowerCase()) ?? tag,
      ),
    );

    const existingIndex = items.findIndex((entry) => entry.id === normalized.id);
    if (existingIndex >= 0) {
      items[existingIndex] = normalized;
    } else {
      items.push(normalized);
    }

    const sorted = sortItems(items);
    this.writeAllItems(sorted);
    this.writeStoredTags([...existingTags, ...normalized.tags]);
    return sorted;
  }

  deleteItem(id: string): Item[] {
    const next = this.readAllItems().filter((item) => item.id !== id);
    this.writeAllItems(next);
    return next;
  }

  reorderItems(orderedIds: string[], category?: Category): Item[] {
    const items = this.readAllItems();
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, index) => {
      orderMap.set(id, index + 1);
    });

    const updated = items.map((item) => {
      if (category && item.category !== category) {
        return item;
      }
      const nextOrder = orderMap.get(item.id);
      return nextOrder !== undefined ? { ...item, order: nextOrder } : item;
    });

    const sorted = sortItems(updated);
    this.writeAllItems(sorted);
    return sorted;
  }

  getLikes(): string[] {
    try {
      const raw = window.localStorage.getItem(LIKES_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((id): id is string => typeof id === "string");
    } catch {
      return [];
    }
  }

  toggleLike(id: string): string[] {
    const likes = this.getLikes();
    const exists = likes.includes(id);
    const next = exists ? likes.filter((entry) => entry !== id) : [...likes, id];
    window.localStorage.setItem(LIKES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("dnyana:likes-updated"));
    return next;
  }

  getTags(): string[] {
    return this.readStoredTags(this.readAllItems());
  }

  addTag(name: string): string[] {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error("Please enter a tag name.");
    }
    const existing = this.getTags();
    const duplicate = existing.find(
      (tag) => tag.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      throw new Error(`Tag "${duplicate}" already exists.`);
    }
    return this.writeStoredTags([...existing, trimmed]);
  }

  renameTag(
    oldTag: string,
    newTag: string,
  ): { items: Item[]; tags: string[] } {
    const trimmedOld = oldTag.trim();
    const trimmedNew = newTag.trim();
    if (!trimmedNew) {
      throw new Error("Tag name cannot be empty.");
    }

    const items = this.readAllItems();
    const existingTags = this.readStoredTags(items);
    const conflict = existingTags.find(
      (tag) =>
        tag.toLowerCase() === trimmedNew.toLowerCase() &&
        tag.toLowerCase() !== trimmedOld.toLowerCase(),
    );
    if (conflict) {
      throw new Error(`Tag "${conflict}" already exists.`);
    }

    const oldLower = trimmedOld.toLowerCase();
    const nextTags = this.writeStoredTags(
      existingTags.map((tag) =>
        tag.toLowerCase() === oldLower ? trimmedNew : tag,
      ),
    );

    const nextItems = items.map((item) => {
      if (!item.tags.some((t) => t.toLowerCase() === oldLower)) {
        return item;
      }
      return {
        ...item,
        tags: dedupeTags(
          item.tags.map((t) => (t.toLowerCase() === oldLower ? trimmedNew : t)),
        ),
      };
    });

    const sortedItems = sortItems(nextItems);
    this.writeAllItems(sortedItems);
    return { items: sortedItems, tags: nextTags };
  }

  deleteTag(tagToDelete: string): { items: Item[]; tags: string[] } {
    const targetLower = tagToDelete.trim().toLowerCase();
    const items = this.readAllItems();
    const existingTags = this.readStoredTags(items);

    const nextItems = items.map((item) => {
      if (!item.tags.some((t) => t.toLowerCase() === targetLower)) {
        return item;
      }
      return {
        ...item,
        tags: item.tags.filter((t) => t.toLowerCase() !== targetLower),
      };
    });

    const sortedItems = sortItems(nextItems);
    this.writeAllItems(sortedItems);

    const nextTags = this.writeStoredTags(
      existingTags.filter((tag) => tag.toLowerCase() !== targetLower),
    );

    return { items: sortedItems, tags: nextTags };
  }
}

let activeStorage: CatalogueStorage = new LocalStorageCatalogue();

export function setCatalogueStorage(storage: CatalogueStorage): void {
  activeStorage = storage;
}

export function getItems(category?: Category): Item[] {
  return activeStorage.getItems(category);
}

export function saveItem(item: Item): Item[] {
  return activeStorage.saveItem(item);
}

export function deleteItem(id: string): Item[] {
  return activeStorage.deleteItem(id);
}

export function reorderItems(
  orderedIds: string[],
  category?: Category,
): Item[] {
  return activeStorage.reorderItems(orderedIds, category);
}

export function getLikes(): string[] {
  return activeStorage.getLikes();
}

export function toggleLike(id: string): string[] {
  return activeStorage.toggleLike(id);
}

export function getTags(): string[] {
  return activeStorage.getTags();
}

export function addTag(name: string): string[] {
  return activeStorage.addTag(name);
}

export function renameTag(
  oldTag: string,
  newTag: string,
): { items: Item[]; tags: string[] } {
  return activeStorage.renameTag(oldTag, newTag);
}

export function deleteTag(tag: string): { items: Item[]; tags: string[] } {
  return activeStorage.deleteTag(tag);
}
