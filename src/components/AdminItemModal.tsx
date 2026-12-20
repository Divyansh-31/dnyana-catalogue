import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  deleteCatalogueImages,
  uploadCatalogueImage,
} from "../lib/catalogueAdmin";
import { getThumbnailUrl } from "../lib/image";
import type { Category, Item, JewelleryAvailability } from "../types";

interface AdminItemModalProps {
  initialItem: Item | null;
  defaultCategory: Category;
  nextOrderByCategory: Record<Category, number>;
  existingTags: string[];
  onSave: (item: Item) => Promise<void>;
  onClose: () => void;
}

const CATEGORIES: Array<{ value: Category; label: string }> = [
  { value: "salon", label: "Salon" },
  { value: "makeup", label: "Makeup" },
  { value: "jewellery", label: "Jewellery" },
];

export function AdminItemModal({
  initialItem,
  defaultCategory,
  nextOrderByCategory,
  existingTags,
  onSave,
  onClose,
}: AdminItemModalProps): JSX.Element {
  const isEditing = initialItem !== null;
  const itemIdRef = useRef<string>(initialItem?.id ?? crypto.randomUUID());
  const sessionUploadsRef = useRef<Set<string>>(new Set());
  const removedExistingRef = useRef<Set<string>>(new Set());

  const [category, setCategory] = useState<Category>(
    initialItem?.category ?? defaultCategory,
  );
  const [name, setName] = useState(initialItem?.name ?? "");
  const [description, setDescription] = useState(initialItem?.description ?? "");
  const [price, setPrice] = useState(
    initialItem ? String(initialItem.price) : "",
  );
  const [durationMins, setDurationMins] = useState(
    initialItem?.durationMins !== undefined
      ? String(initialItem.durationMins)
      : "60",
  );
  const [availability, setAvailability] = useState<JewelleryAvailability[]>(
    initialItem?.availability ?? ["buy"],
  );
  const [tags, setTags] = useState<string[]>(initialItem?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [images, setImages] = useState<string[]>(initialItem?.images ?? []);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCancel = useCallback(() => {
    const unsavedUploads = Array.from(sessionUploadsRef.current);
    if (unsavedUploads.length > 0) {
      void deleteCatalogueImages(unsavedUploads).catch(() => {
        // Best-effort cleanup of abandoned uploads.
      });
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving && !isProcessingImages) {
        handleCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleCancel, isProcessingImages, isSaving]);

  const tagSuggestions = useMemo(() => {
    const query = tagInput.trim().toLowerCase();
    return existingTags.filter((tag) => {
      if (tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return false;
      if (!query) return true;
      return tag.toLowerCase().includes(query);
    });
  }, [existingTags, tagInput, tags]);

  function addTag(rawTag: string): void {
    const trimmed = rawTag.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const canonical =
      existingTags.find((tag) => tag.toLowerCase() === lower) ?? trimmed;
    if (!tags.some((tag) => tag.toLowerCase() === lower)) {
      setTags((prev) => [...prev, canonical]);
    }
    setTagInput("");
  }

  function removeTag(tagToRemove: string): void {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  }

  function handleTagKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(tagInput);
    } else if (event.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function toggleAvailability(option: JewelleryAvailability): void {
    setAvailability((prev) =>
      prev.includes(option)
        ? prev.filter((entry) => entry !== option)
        : [...prev, option],
    );
  }

  function handleAddImageUrl(): void {
    const url = imageUrlInput.trim();
    if (!url) return;
    setImages((prev) => [...prev, url]);
    setImageUrlInput("");
    setError(null);
  }

  async function handleFileUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsProcessingImages(true);
    setError(null);

    try {
      const files = Array.from(fileList);
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const publicUrl = await uploadCatalogueImage(itemIdRef.current, file);
        sessionUploadsRef.current.add(publicUrl);
        uploadedUrls.push(publicUrl);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload image.",
      );
    } finally {
      setIsProcessingImages(false);
      event.target.value = "";
    }
  }

  function moveImage(fromIndex: number, toIndex: number): void {
    if (
      toIndex < 0 ||
      toIndex >= images.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }

  function handleRemoveImage(indexToRemove: number): void {
    const targetUrl = images[indexToRemove];
    if (!targetUrl) return;

    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));

    if (sessionUploadsRef.current.has(targetUrl)) {
      sessionUploadsRef.current.delete(targetUrl);
      void deleteCatalogueImages([targetUrl]).catch(() => {
        // Best-effort cleanup of uncommitted upload.
      });
    } else {
      removedExistingRef.current.add(targetUrl);
    }
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const parsedPrice = Number(price);

    if (!trimmedName) {
      setError("Please enter an item name.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Please enter a valid price in ₹.");
      return;
    }
    if (images.length === 0) {
      setError("Please add at least one image.");
      return;
    }

    const pendingTag = tagInput.trim();
    const pendingLower = pendingTag.toLowerCase();
    const canonicalPending =
      existingTags.find((tag) => tag.toLowerCase() === pendingLower) ??
      pendingTag;
    const finalTags =
      pendingTag && !tags.some((tag) => tag.toLowerCase() === pendingLower)
        ? [...tags, canonicalPending]
        : tags;

    const itemOrder =
      initialItem && initialItem.category === category
        ? initialItem.order
        : nextOrderByCategory[category];

    const nextItem: Item = {
      id: itemIdRef.current,
      category,
      name: trimmedName,
      description: trimmedDesc,
      price: parsedPrice,
      images,
      tags: finalTags,
      archived: initialItem?.archived ?? false,
      createdAt: initialItem?.createdAt ?? new Date().toISOString(),
      order: itemOrder,
    };

    if (category === "salon" || category === "makeup") {
      const parsedDuration = Number(durationMins);
      if (Number.isFinite(parsedDuration) && parsedDuration > 0) {
        nextItem.durationMins = Math.round(parsedDuration);
      }
    } else if (category === "jewellery" && availability.length > 0) {
      nextItem.availability = availability;
    }

    setIsSaving(true);
    try {
      await onSave(nextItem);
      sessionUploadsRef.current.clear();

      const removedUrls = Array.from(removedExistingRef.current);
      if (removedUrls.length > 0) {
        removedExistingRef.current.clear();
        void deleteCatalogueImages(removedUrls).catch(() => {
          // Best-effort storage cleanup after item update.
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save item.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={() => {
          if (!isSaving && !isProcessingImages) handleCancel();
        }}
        className="fixed inset-0 bg-[#302126]/50 backdrop-blur-[2px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={
          isEditing ? `Edit ${initialItem.name}` : "Add catalogue item"
        }
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#d6ad91]/50 bg-[#fff9f5] text-[#302126] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#d6ad91]/40 px-6 py-5">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#a85d70]">
              {isEditing ? "Update entry" : "New entry"}
            </p>
            <h2 className="mt-1 font-heading text-3xl text-[#762f40]">
              {isEditing ? "Edit item" : "Add item"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSaving}
            aria-label="Close item form"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#302126] transition-colors hover:bg-[#f5e9e4] disabled:opacity-40"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
            {error && (
              <div
                role="alert"
                className="border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800"
              >
                {error}
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70">
                  Category
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((option) => {
                    const selected = category === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setCategory(option.value)}
                        className={`h-10 border text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                          selected
                            ? "border-[#762f40] bg-[#762f40] text-[#fff9f5]"
                            : "border-[#d6ad91]/70 bg-[#fff9f5] text-[#302126]/75 hover:border-[#762f40]/50"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="item-name"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
                >
                  Name
                </label>
                <input
                  id="item-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Signature Bridal Artistry"
                  className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] px-3.5 text-sm text-[#302126] focus:border-[#762f40]"
                />
              </div>

              <div>
                <label
                  htmlFor="item-price"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
                >
                  Price (₹)
                </label>
                <input
                  id="item-price"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="2500"
                  className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] px-3.5 text-sm text-[#302126] focus:border-[#762f40]"
                />
              </div>

              {category === "salon" || category === "makeup" ? (
                <div>
                  <label
                    htmlFor="item-duration"
                    className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
                  >
                    Time needed (minutes)
                  </label>
                  <input
                    id="item-duration"
                    type="number"
                    min={5}
                    step={5}
                    value={durationMins}
                    onChange={(e) => setDurationMins(e.target.value)}
                    placeholder="60"
                    className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] px-3.5 text-sm text-[#302126] focus:border-[#762f40]"
                  />
                </div>
              ) : (
                <div>
                  <span className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70">
                    Availability (display only)
                  </span>
                  <div className="flex h-11 items-center gap-6 border border-[#d6ad91]/70 bg-[#fff9f5] px-3.5">
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={availability.includes("buy")}
                        onChange={() => toggleAvailability("buy")}
                        className="h-4 w-4 accent-[#762f40]"
                      />
                      <span>Buy</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={availability.includes("rent")}
                        onChange={() => toggleAvailability("rent")}
                        className="h-4 w-4 accent-[#762f40]"
                      />
                      <span>Rent</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="sm:col-span-2">
                <label
                  htmlFor="item-description"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
                >
                  Description
                </label>
                <textarea
                  id="item-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the ritual, finish, or craftsmanship..."
                  className="w-full border border-[#d6ad91]/70 bg-[#fff9f5] p-3.5 text-sm leading-6 text-[#302126] focus:border-[#762f40]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="item-tag-input"
                className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
              >
                Tags (press Enter to add)
              </label>

              <div className="flex flex-wrap items-center gap-2 border border-[#d6ad91]/70 bg-[#fff9f5] p-2.5 focus-within:border-[#762f40] focus-within:ring-2 focus-within:ring-[#762f40]/35">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-[#762f40] px-3 py-1 text-xs font-medium text-[#fff9f5]"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="rounded-full p-0.5 hover:bg-[#fff9f5]/20"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}

                <input
                  id="item-tag-input"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder={
                    tags.length === 0
                      ? "Type a tag & press Enter..."
                      : "Add tag..."
                  }
                  className="min-w-[140px] flex-1 bg-transparent px-1.5 py-1 text-sm text-[#302126] placeholder:text-[#302126]/40 focus:outline-none"
                />
              </div>

              {tagSuggestions.length > 0 && (
                <div className="mt-2.5">
                  <p className="mb-1.5 text-[10px] uppercase tracking-[0.15em] text-[#302126]/55">
                    Suggestions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {tagSuggestions.slice(0, 14).map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => addTag(suggestion)}
                        className="rounded-full border border-[#d6ad91]/60 bg-[#f5e9e4]/60 px-2.5 py-1 text-[11px] text-[#302126]/80 transition-colors hover:border-[#762f40] hover:text-[#762f40]"
                      >
                        + {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-[#d6ad91]/35 pt-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70">
                    Images ({images.length})
                  </p>
                  <p className="text-xs text-[#302126]/55">
                    JPEG, PNG, or WebP up to 10 MB. Stored as WebP with thumbnails.
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 border border-[#762f40] bg-[#762f40] px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#fff9f5] transition-colors hover:bg-[#a85d70] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#762f40]">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {isProcessingImages ? "Uploading..." : "Upload files"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={isProcessingImages || isSaving}
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a85d70]" />
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="Paste image URL (https://...)"
                    aria-label="Image URL"
                    className="h-10 w-full border border-[#d6ad91]/70 bg-[#fff9f5] pl-9 pr-3 text-sm text-[#302126] placeholder:text-[#302126]/40 focus:border-[#762f40]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="h-10 border border-[#d6ad91] bg-[#f5e9e4] px-4 text-[10px] font-medium uppercase tracking-[0.16em] text-[#762f40] transition-colors hover:bg-[#762f40] hover:text-[#fff9f5]"
                >
                  Add URL
                </button>
              </div>

              {images.length > 0 && (
                <ul className="mt-4 space-y-2.5">
                  {images.map((src, idx) => (
                    <li
                      key={`${idx}-${src.slice(0, 48)}`}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) {
                          moveImage(dragIndex, idx);
                          setDragIndex(null);
                        }
                      }}
                      onDragEnd={() => setDragIndex(null)}
                      className={`flex items-center gap-3 border p-2.5 transition-colors ${
                        dragIndex === idx
                          ? "border-[#762f40] bg-[#f5e9e4]/70"
                          : "border-[#d6ad91]/50 bg-[#fff9f5]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="cursor-grab text-[#302126]/40 hover:text-[#762f40]"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>

                      <img
                        src={getThumbnailUrl(src)}
                        alt={`${name || "Item"} — image ${idx + 1}`}
                        loading="lazy"
                        className="h-14 w-12 shrink-0 bg-[#f5e9e4] object-cover"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {idx === 0 ? (
                            <span className="inline-flex items-center gap-1 bg-[#762f40] px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.14em] text-[#fff9f5]">
                              <Star className="h-2.5 w-2.5 fill-current" /> Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => moveImage(idx, 0)}
                              className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#762f40] underline decoration-[#d6ad91] underline-offset-4 hover:text-[#a85d70]"
                            >
                              Set as cover
                            </button>
                          )}
                        </div>
                        <p className="mt-1 truncate text-[11px] text-[#302126]/55">
                          {src}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label="Move image up"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#302126]/70 hover:bg-[#f5e9e4] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, idx + 1)}
                          disabled={idx === images.length - 1}
                          aria-label="Move image down"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#302126]/70 hover:bg-[#f5e9e4] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label="Remove image"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#d6ad91]/40 bg-[#f5e9e4]/40 px-6 py-4">
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSaving}
              className="h-11 border border-[#d6ad91] px-5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#302126] transition-colors hover:bg-[#f5e9e4] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessingImages || isSaving}
              className="h-11 bg-[#762f40] px-7 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70] disabled:opacity-50"
            >
              {isSaving
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Add to catalogue"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
