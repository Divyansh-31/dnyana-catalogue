import { dedupeTags, mapRowToItem, type ItemRow } from "./catalogue";
import { processImageForUpload } from "./image";
import { CATALOGUE_BUCKET, getAdminSupabase } from "./supabase";
import type { Item } from "../types";

function mapItemToRow(item: Item): Omit<ItemRow, "created_at"> {
  const isJewellery = item.category === "jewellery";
  return {
    id: item.id,
    category: item.category,
    name: item.name.trim(),
    description: item.description.trim(),
    price: item.price,
    images: item.images,
    tags: dedupeTags(item.tags),
    duration_mins:
      !isJewellery && item.durationMins !== undefined ? item.durationMins : null,
    availability:
      isJewellery && item.availability && item.availability.length > 0
        ? item.availability
        : null,
    sort_order: item.order,
    archived: Boolean(item.archived),
  };
}

export async function getAllItemsAdmin(): Promise<Item[]> {
  const supabase = await getAdminSupabase();
  const { data, error } = await supabase
    .from("items")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message || "Failed to load admin items.");
  }

  return ((data ?? []) as ItemRow[]).map(mapRowToItem);
}

export async function saveItem(item: Item): Promise<Item> {
  const supabase = await getAdminSupabase();
  const row = mapItemToRow(item);

  const { data, error } = await supabase
    .from("items")
    .upsert(row, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to save item.");
  }

  if (row.tags && row.tags.length > 0) {
    const existingTags = await getTags().catch(() => []);
    const existingLower = new Set(existingTags.map((t) => t.toLowerCase()));
    const missing = row.tags.filter((t) => !existingLower.has(t.toLowerCase()));
    if (missing.length > 0) {
      await supabase
        .from("tags")
        .upsert(
          missing.map((name) => ({ name })),
          { onConflict: "name", ignoreDuplicates: true },
        );
    }
  }

  return mapRowToItem(data as ItemRow);
}

export async function archiveItem(id: string): Promise<void> {
  const supabase = await getAdminSupabase();
  const { error } = await supabase
    .from("items")
    .update({ archived: true })
    .eq("id", id);

  if (error) {
    throw new Error(error.message || "Failed to archive item.");
  }
}

export async function restoreItem(id: string): Promise<void> {
  const supabase = await getAdminSupabase();
  const { error } = await supabase
    .from("items")
    .update({ archived: false })
    .eq("id", id);

  if (error) {
    throw new Error(error.message || "Failed to restore item.");
  }
}

export async function deleteItemPermanently(
  item: Pick<Item, "id" | "images">,
): Promise<void> {
  const supabase = await getAdminSupabase();
  const { error } = await supabase.from("items").delete().eq("id", item.id);
  if (error) {
    throw new Error(error.message || "Failed to permanently delete item.");
  }
  if (item.images.length > 0) {
    await deleteCatalogueImages(item.images).catch(() => {
      // Best-effort storage cleanup after database deletion.
    });
  }
}

export async function reorderItems(orderedIds: string[]): Promise<void> {
  const supabase = await getAdminSupabase();
  const updates = orderedIds.map((id, index) =>
    supabase
      .from("items")
      .update({ sort_order: index + 1 })
      .eq("id", id),
  );
  const results = await Promise.all(updates);
  const failed = results.find((res) => res.error);
  if (failed?.error) {
    throw new Error(failed.error.message || "Failed to reorder items.");
  }
}

export async function uploadCatalogueImage(
  itemId: string,
  file: File,
): Promise<string> {
  const supabase = await getAdminSupabase();
  const { fullBlob, thumbBlob } = await processImageForUpload(file);
  const uuid = crypto.randomUUID();
  const fullPath = `items/${itemId}/${uuid}.webp`;
  const thumbPath = `items/${itemId}/${uuid}-thumb.webp`;

  const { error: fullError } = await supabase.storage
    .from(CATALOGUE_BUCKET)
    .upload(fullPath, fullBlob, {
      contentType: "image/webp",
      upsert: false,
    });

  if (fullError) {
    throw new Error(fullError.message || "Failed to upload image.");
  }

  const { error: thumbError } = await supabase.storage
    .from(CATALOGUE_BUCKET)
    .upload(thumbPath, thumbBlob, {
      contentType: "image/webp",
      upsert: false,
    });

  if (thumbError) {
    await supabase.storage.from(CATALOGUE_BUCKET).remove([fullPath]);
    throw new Error(thumbError.message || "Failed to upload image thumbnail.");
  }

  const { data } = supabase.storage
    .from(CATALOGUE_BUCKET)
    .getPublicUrl(fullPath);

  return data.publicUrl;
}

function extractCatalogueStoragePaths(url: string): string[] {
  const marker = `/storage/v1/object/public/${CATALOGUE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return [];

  const rawPath = decodeURIComponent(
    url.slice(idx + marker.length).split(/[?#]/)[0],
  );
  if (!rawPath) return [];

  const paths = new Set<string>([rawPath]);
  if (rawPath.endsWith("-thumb.webp")) {
    paths.add(rawPath.replace(/-thumb\.webp$/i, ".webp"));
  } else if (rawPath.endsWith(".webp")) {
    paths.add(rawPath.replace(/\.webp$/i, "-thumb.webp"));
  }
  return Array.from(paths);
}

export async function deleteCatalogueImages(urls: string[]): Promise<void> {
  const paths = Array.from(
    new Set(urls.flatMap((url) => extractCatalogueStoragePaths(url))),
  );
  if (paths.length === 0) return;

  const supabase = await getAdminSupabase();
  const { error } = await supabase.storage
    .from(CATALOGUE_BUCKET)
    .remove(paths);

  if (error) {
    throw new Error(error.message || "Failed to remove image from storage.");
  }
}

export async function getTags(): Promise<string[]> {
  const supabase = await getAdminSupabase();
  const { data, error } = await supabase
    .from("tags")
    .select("name")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(error.message || "Failed to load tags.");
  }

  const names = ((data ?? []) as Array<{ name: string }>).map((row) => row.name);
  return dedupeTags(names).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

export async function addTag(name: string): Promise<string[]> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Please enter a tag name.");
  }

  const existing = await getTags();
  const duplicate = existing.find(
    (tag) => tag.toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate) {
    throw new Error(`Tag "${duplicate}" already exists.`);
  }

  const supabase = await getAdminSupabase();
  const { error } = await supabase.from("tags").insert({ name: trimmed });
  if (error) {
    throw new Error(error.message || "Failed to add tag.");
  }

  return getTags();
}

export async function renameTag(oldName: string, newName: string): Promise<void> {
  const trimmedOld = oldName.trim();
  const trimmedNew = newName.trim();
  if (!trimmedNew) {
    throw new Error("Tag name cannot be empty.");
  }

  const existing = await getTags();
  const conflict = existing.find(
    (tag) =>
      tag.toLowerCase() === trimmedNew.toLowerCase() &&
      tag.toLowerCase() !== trimmedOld.toLowerCase(),
  );
  if (conflict) {
    throw new Error(`Tag "${conflict}" already exists.`);
  }

  const supabase = await getAdminSupabase();
  const { error } = await supabase.rpc("rename_tag", {
    old_name: trimmedOld,
    new_name: trimmedNew,
  });

  if (error) {
    throw new Error(error.message || "Failed to rename tag.");
  }
}

export async function deleteTag(tagName: string): Promise<void> {
  const supabase = await getAdminSupabase();
  const { error } = await supabase.rpc("delete_tag", {
    tag_name: tagName.trim(),
  });

  if (error) {
    throw new Error(error.message || "Failed to delete tag.");
  }
}
