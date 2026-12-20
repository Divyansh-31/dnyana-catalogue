import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Eye,
  EyeOff,
  GripVertical,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Tag,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AdminItemModal } from "../components/AdminItemModal";
import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";
import { ADMIN_PASSWORD, ADMIN_SESSION_KEY } from "../config";
import {
  addTag,
  deleteItem,
  deleteTag,
  getItems,
  getTags,
  renameTag,
  reorderItems,
  saveItem,
} from "../lib/catalogue";
import type { Category, Item } from "../types";

type AdminTab = Category | "tags";

const TABS: Array<{ value: AdminTab; label: string }> = [
  { value: "salon", label: "Salon" },
  { value: "makeup", label: "Makeup" },
  { value: "jewellery", label: "Jewellery" },
  { value: "tags", label: "Tags" },
];

export function AdminPage(): JSX.Element {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [items, setItems] = useState<Item[]>(() => getItems());
  const [tags, setTags] = useState<string[]>(() => getTags());
  const [activeTab, setActiveTab] = useState<AdminTab>("salon");
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Item | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [newTagInput, setNewTagInput] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [draftTagName, setDraftTagName] = useState("");
  const [deleteTagTarget, setDeleteTagTarget] = useState<string | null>(null);

  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const syncAll = () => {
      setItems(getItems());
      setTags(getTags());
    };
    window.addEventListener("dnyana:items-updated", syncAll);
    window.addEventListener("dnyana:tags-updated", syncAll);
    window.addEventListener("storage", syncAll);
    return () => {
      window.removeEventListener("dnyana:items-updated", syncAll);
      window.removeEventListener("dnyana:tags-updated", syncAll);
      window.removeEventListener("storage", syncAll);
    };
  }, []);

  const itemsByCategory = useMemo(() => {
    const grouped: Record<Category, Item[]> = {
      salon: [],
      makeup: [],
      jewellery: [],
    };
    for (const item of items) {
      grouped[item.category].push(item);
    }
    return grouped;
  }, [items]);

  const tagUsageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const tag of item.tags) {
        const lower = tag.toLowerCase();
        counts.set(lower, (counts.get(lower) ?? 0) + 1);
      }
    }
    return counts;
  }, [items]);

  const nextOrderByCategory = useMemo(() => {
    const maxOrder = (list: Item[]) =>
      list.reduce((max, item) => Math.max(max, item.order), 0) + 1;
    return {
      salon: maxOrder(itemsByCategory.salon),
      makeup: maxOrder(itemsByCategory.makeup),
      jewellery: maxOrder(itemsByCategory.jewellery),
    };
  }, [itemsByCategory]);

  function handleUnlock(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      try {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
      } catch {
        // Ignore sessionStorage failures in restricted contexts.
      }
      setUnlocked(true);
      setPasswordInput("");
      setAuthError(null);
    } else {
      setAuthError("Incorrect password. Please try again.");
    }
  }

  function handleLock(): void {
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore sessionStorage failures.
    }
    setUnlocked(false);
    setPasswordInput("");
    setAuthError(null);
  }

  function handleSaveItem(nextItem: Item): void {
    const updated = saveItem(nextItem);
    setItems(updated);
    setTags(getTags());
    setActiveTab(nextItem.category);
    setEditingItem(null);
    setIsAddModalOpen(false);
    setStatusBanner({
      type: "success",
      text: `Saved "${nextItem.name}".`,
    });
  }

  function handleConfirmDelete(): void {
    if (!deleteTarget) return;
    const updated = deleteItem(deleteTarget.id);
    setItems(updated);
    setStatusBanner({
      type: "success",
      text: `Deleted "${deleteTarget.name}".`,
    });
    setDeleteTarget(null);
  }

  function moveCategoryItem(
    category: Category,
    fromIndex: number,
    toIndex: number,
  ): void {
    const list = itemsByCategory[category];
    if (toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) {
      return;
    }
    const reordered = [...list];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    const updated = reorderItems(
      reordered.map((entry) => entry.id),
      category,
    );
    setItems(updated);
  }

  function handleAddTagSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setTagError(null);
    try {
      const nextTags = addTag(newTagInput);
      setTags(nextTags);
      setStatusBanner({
        type: "success",
        text: `Added tag "${newTagInput.trim()}".`,
      });
      setNewTagInput("");
    } catch (err) {
      setTagError(err instanceof Error ? err.message : "Could not add tag.");
    }
  }

  function handleRenameTagSubmit(oldTag: string): void {
    setTagError(null);
    const trimmed = draftTagName.trim();
    if (!trimmed || trimmed === oldTag) {
      setEditingTag(null);
      return;
    }
    try {
      const result = renameTag(oldTag, trimmed);
      setItems(result.items);
      setTags(result.tags);
      setEditingTag(null);
      setStatusBanner({
        type: "success",
        text: `Renamed tag "${oldTag}" to "${trimmed}".`,
      });
    } catch (err) {
      setTagError(err instanceof Error ? err.message : "Could not rename tag.");
    }
  }

  function handleConfirmDeleteTag(): void {
    if (!deleteTagTarget) return;
    const result = deleteTag(deleteTagTarget);
    setItems(result.items);
    setTags(result.tags);
    setStatusBanner({
      type: "success",
      text: `Deleted tag "${deleteTagTarget}".`,
    });
    setDeleteTagTarget(null);
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-[1280px] flex-1 items-center justify-center px-6 py-16 lg:px-10">
          <div className="w-full max-w-md border border-[#d6ad91]/60 bg-[#fff9f5] p-8 shadow-sm sm:p-10">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d6ad91] text-[#762f40]">
              <Lock className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <p className="mt-5 text-[10px] font-medium uppercase tracking-[0.24em] text-[#a85d70]">
              Studio Management
            </p>
            <h1 className="mt-2 font-heading text-4xl text-[#762f40]">
              Catalogue Admin
            </h1>
            <p className="mt-2 text-xs leading-6 text-[#302126]/65">
              Enter the studio password to manage items, images, and tags. Note: this gate is client-side only for editorial convenience and is not a secure backend lock.
            </p>

            <form onSubmit={handleUnlock} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    autoFocus
                    required
                    placeholder="Enter password"
                    className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] pl-3.5 pr-10 text-sm text-[#302126] focus:border-[#762f40]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#302126]/55 hover:bg-[#f5e9e4] hover:text-[#762f40]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {authError && (
                <p role="alert" className="text-xs text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="h-11 w-full bg-[#762f40] text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70]"
              >
                Unlock Admin
              </button>
            </form>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const activeCategory: Category | null =
    activeTab === "tags" ? null : activeTab;
  const activeItems = activeCategory ? itemsByCategory[activeCategory] : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-10 sm:py-14 lg:px-10">
        <header className="flex flex-col gap-6 border-b border-[#d6ad91]/40 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[#a85d70]">
              Studio Management
            </p>
            <h1 className="mt-2 font-heading text-4xl text-[#762f40] sm:text-5xl">
              Catalogue Admin
            </h1>
            <p className="mt-2 text-xs text-[#302126]/65">
              Changes save directly to local storage and update the public catalogue immediately.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLock}
            className="inline-flex h-10 w-fit items-center gap-1.5 border border-[#d6ad91]/60 px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#302126]/75 transition-colors hover:border-[#762f40] hover:text-[#762f40]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Lock
          </button>
        </header>

        {statusBanner && (
          <div
            role="status"
            className={`mt-6 flex items-center justify-between border px-4 py-3 text-xs ${
              statusBanner.type === "error"
                ? "border-red-300 bg-red-50 text-red-800"
                : "border-[#d6ad91] bg-[#f5e9e4]/70 text-[#302126]"
            }`}
          >
            <span>{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="ml-4 text-[10px] font-medium uppercase tracking-[0.14em] text-[#762f40] underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-4 border-b border-[#d6ad91]/40 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Admin sections"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.value;
              const count =
                tab.value === "tags"
                  ? tags.length
                  : itemsByCategory[tab.value].length;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.value);
                    setTagError(null);
                    setEditingTag(null);
                  }}
                  className={`inline-flex h-10 items-center gap-2 border px-4 text-xs font-medium uppercase tracking-[0.15em] transition-colors sm:px-5 ${
                    active
                      ? "border-[#762f40] bg-[#762f40] text-[#fff9f5]"
                      : "border-[#d6ad91]/60 bg-[#fff9f5] text-[#302126]/75 hover:border-[#762f40]/50 hover:text-[#762f40]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      active
                        ? "bg-[#fff9f5]/20 text-[#fff9f5]"
                        : "bg-[#f5e9e4] text-[#762f40]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {activeTab !== "tags" && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex h-10 items-center justify-center gap-2 bg-[#762f40] px-5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70]"
            >
              <Plus className="h-4 w-4" />
              Add item
            </button>
          )}
        </div>

        {activeTab === "tags" ? (
          <section aria-label="Manage tags" className="mt-6 space-y-6">
            <div>
              <p className="text-xs leading-6 text-[#302126]/65">
                Add standalone tags, rename tags across all items, or delete tags globally. Tag names are unique regardless of capitalisation.
              </p>

              <form
                onSubmit={handleAddTagSubmit}
                className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => {
                    setNewTagInput(e.target.value);
                    if (tagError) setTagError(null);
                  }}
                  placeholder="New tag name (e.g. festive)"
                  aria-label="New tag name"
                  className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] px-3.5 text-sm text-[#302126] placeholder:text-[#302126]/40 focus:border-[#762f40] sm:max-w-sm"
                />
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center gap-2 bg-[#762f40] px-6 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70]"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </form>

              {tagError && (
                <p role="alert" className="mt-2 text-xs text-red-700">
                  {tagError}
                </p>
              )}
            </div>

            {tags.length === 0 ? (
              <div className="border border-[#d6ad91]/50 bg-[#f5e9e4]/40 px-6 py-12 text-center">
                <Tag
                  className="mx-auto h-6 w-6 text-[#a85d70]"
                  strokeWidth={1.5}
                />
                <p className="mt-2 font-heading text-2xl text-[#762f40]">
                  No tags yet
                </p>
                <p className="mt-1 text-xs text-[#302126]/65">
                  Use the input above to create your first tag.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#d6ad91]/35 border border-[#d6ad91]/50 bg-[#fff9f5]">
                {tags.map((tag) => {
                  const count = tagUsageCounts.get(tag.toLowerCase()) ?? 0;
                  const isEditing = editingTag === tag;

                  return (
                    <li
                      key={tag}
                      className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleRenameTagSubmit(tag);
                          }}
                          className="flex flex-1 flex-wrap items-center gap-2"
                        >
                          <input
                            type="text"
                            value={draftTagName}
                            onChange={(e) => {
                              setDraftTagName(e.target.value);
                              if (tagError) setTagError(null);
                            }}
                            autoFocus
                            aria-label={`Rename tag ${tag}`}
                            className="h-10 min-w-0 flex-1 border border-[#762f40] bg-[#fff9f5] px-3 text-sm text-[#302126]"
                          />
                          <button
                            type="submit"
                            className="inline-flex h-10 items-center gap-1.5 bg-[#762f40] px-4 text-[10px] font-medium uppercase tracking-[0.14em] text-[#fff9f5] hover:bg-[#a85d70]"
                          >
                            <Check className="h-3.5 w-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTag(null);
                              setTagError(null);
                            }}
                            className="inline-flex h-10 items-center border border-[#d6ad91] px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#302126]/75 hover:bg-[#f5e9e4]"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="rounded-full bg-[#f5e9e4] px-3 py-1 text-xs font-medium text-[#762f40]">
                              {tag}
                            </span>
                            <span className="text-xs text-[#302126]/55">
                              {count} {count === 1 ? "item" : "items"}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setTagError(null);
                                setEditingTag(tag);
                                setDraftTagName(tag);
                              }}
                              className="inline-flex h-9 items-center gap-1.5 border border-[#d6ad91] px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#762f40] transition-colors hover:bg-[#f5e9e4]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTagTarget(tag)}
                              className="inline-flex h-9 items-center gap-1.5 border border-red-200 px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-red-700 transition-colors hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <>
            <p className="mt-4 text-xs text-[#302126]/55">
              Drag rows or use the up/down arrows to set the display order on the public {activeCategory} page.
            </p>

            {activeItems.length === 0 ? (
              <div className="mt-6 border border-[#d6ad91]/50 bg-[#f5e9e4]/40 px-6 py-14 text-center">
                <p className="font-heading text-3xl text-[#762f40]">
                  No items in {activeCategory} yet
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setIsAddModalOpen(true);
                  }}
                  className="mt-5 inline-flex h-10 items-center gap-2 bg-[#762f40] px-6 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] hover:bg-[#a85d70]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add first item
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {activeItems.map((item, idx) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedId(item.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (
                        !activeCategory ||
                        !draggedId ||
                        draggedId === item.id
                      ) {
                        return;
                      }
                      const fromIdx = activeItems.findIndex(
                        (x) => x.id === draggedId,
                      );
                      if (fromIdx >= 0) {
                        moveCategoryItem(activeCategory, fromIdx, idx);
                      }
                      setDraggedId(null);
                    }}
                    onDragEnd={() => setDraggedId(null)}
                    className={`flex flex-col gap-4 border p-4 transition-colors md:flex-row md:items-center md:justify-between ${
                      draggedId === item.id
                        ? "border-[#762f40] bg-[#f5e9e4]/75"
                        : "border-[#d6ad91]/50 bg-[#fff9f5]"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                      <div className="flex flex-col items-center gap-0.5 pt-1 sm:flex-row sm:gap-1 sm:pt-0">
                        <span
                          aria-hidden="true"
                          title="Drag to reorder"
                          className="cursor-grab p-1 text-[#302126]/40 hover:text-[#762f40]"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            activeCategory &&
                            moveCategoryItem(activeCategory, idx, idx - 1)
                          }
                          disabled={idx === 0}
                          aria-label={`Move ${item.name} up`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#302126]/65 hover:bg-[#f5e9e4] disabled:opacity-25"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            activeCategory &&
                            moveCategoryItem(activeCategory, idx, idx + 1)
                          }
                          disabled={idx === activeItems.length - 1}
                          aria-label={`Move ${item.name} down`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#302126]/65 hover:bg-[#f5e9e4] disabled:opacity-25"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#f5e9e4]">
                        {item.images[0] && (
                          <img
                            src={item.images[0]}
                            alt={item.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h2 className="font-heading text-2xl text-[#762f40]">
                            {item.name}
                          </h2>
                          <span className="text-sm font-semibold tabular-nums text-[#302126]">
                            ₹{item.price.toLocaleString("en-IN")}
                          </span>
                          {(item.category === "salon" ||
                            item.category === "makeup") &&
                            item.durationMins !== undefined && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#a85d70]">
                                <Clock className="h-3 w-3" />{" "}
                                {item.durationMins} min
                              </span>
                            )}
                          {item.category === "jewellery" &&
                            item.availability &&
                            item.availability.length > 0 && (
                              <span className="border border-[#762f40]/25 bg-[#762f40]/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#762f40]">
                                {item.availability.includes("buy") &&
                                item.availability.includes("rent")
                                  ? "Buy / Rent"
                                  : item.availability.includes("buy")
                                    ? "Buy"
                                    : "Rent"}
                              </span>
                            )}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-[#f5e9e4] px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#302126]/75"
                            >
                              {tag}
                            </span>
                          ))}
                          <span className="px-1.5 py-0.5 text-[10px] text-[#302126]/45">
                            {item.images.length}{" "}
                            {item.images.length === 1 ? "photo" : "photos"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#d6ad91]/25 pt-3 md:border-t-0 md:pt-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(item);
                          setIsAddModalOpen(true);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#d6ad91] px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#762f40] transition-colors hover:bg-[#f5e9e4]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex h-9 items-center gap-1.5 border border-red-200 px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-red-700 transition-colors hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />

      {isAddModalOpen && (
        <AdminItemModal
          initialItem={editingItem}
          defaultCategory={activeCategory ?? "salon"}
          nextOrderByCategory={nextOrderByCategory}
          existingTags={tags}
          onSave={handleSaveItem}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingItem(null);
          }}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={() => setDeleteTarget(null)}
            className="fixed inset-0 bg-[#302126]/50 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm item deletion"
            className="relative z-10 w-full max-w-md border border-[#d6ad91]/60 bg-[#fff9f5] p-6 shadow-2xl"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#a85d70]">
              Confirm deletion
            </p>
            <h2 className="mt-2 font-heading text-3xl text-[#762f40]">
              Delete &ldquo;{deleteTarget.name}&rdquo;?
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#302126]/70">
              This removes the item from your catalogue storage immediately.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-10 border border-[#d6ad91] px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#302126] hover:bg-[#f5e9e4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-10 bg-red-700 px-5 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-red-800"
              >
                Delete item
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTagTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={() => setDeleteTagTarget(null)}
            className="fixed inset-0 bg-[#302126]/50 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm tag deletion"
            className="relative z-10 w-full max-w-md border border-[#d6ad91]/60 bg-[#fff9f5] p-6 shadow-2xl"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#a85d70]">
              Confirm tag deletion
            </p>
            <h2 className="mt-2 font-heading text-3xl text-[#762f40]">
              Delete tag &ldquo;{deleteTagTarget}&rdquo;?
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#302126]/70">
              This removes the tag from the tag list and from every item that currently uses it.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTagTarget(null)}
                className="h-10 border border-[#d6ad91] px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#302126] hover:bg-[#f5e9e4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteTag}
                className="h-10 bg-red-700 px-5 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-red-800"
              >
                Delete tag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
