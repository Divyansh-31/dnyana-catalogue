import {
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  ExternalLink,
  GripVertical,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import logoImg from "../assets/logo.jpg";
import { AdminItemModal } from "../components/AdminItemModal";
import {
  addTag,
  archiveItem,
  deleteItemPermanently,
  deleteTag,
  getAllItemsAdmin,
  getTags,
  renameTag,
  reorderItems,
  restoreItem,
  saveItem,
} from "../lib/catalogueAdmin";
import { getThumbnailUrl } from "../lib/image";
import { getAdminSupabase } from "../lib/supabase";
import type { Category, Item } from "../types";

type AdminTab = Category | "archived" | "tags";

const TABS: Array<{ value: AdminTab; label: string }> = [
  { value: "salon", label: "Salon" },
  { value: "makeup", label: "Makeup" },
  { value: "jewellery", label: "Jewellery" },
  { value: "archived", label: "Archived" },
  { value: "tags", label: "Tags" },
];

const CATEGORY_LABELS: Record<Category, string> = {
  salon: "Salon",
  makeup: "Makeup",
  jewellery: "Jewellery",
};

const PUBLIC_SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL ?? "").trim();

export function AdminPage(): JSX.Element {
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  const [items, setItems] = useState<Item[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("salon");
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<Item | null>(null);
  const [permanentDeleteTarget, setPermanentDeleteTarget] =
    useState<Item | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [newTagInput, setNewTagInput] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [draftTagName, setDraftTagName] = useState("");
  const [renameTagConfirm, setRenameTagConfirm] = useState<{
    oldName: string;
    newName: string;
  } | null>(null);
  const [deleteTagTarget, setDeleteTagTarget] = useState<string | null>(null);
  const [tagBusy, setTagBusy] = useState(false);

  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    void getAdminSupabase()
      .then(async (supabase) => {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        setHasSession(Boolean(data.session));
        setAuthChecked(true);

        const { data: listener } = supabase.auth.onAuthStateChange(
          (_event, session) => {
            if (!active) return;
            setHasSession(Boolean(session));
            setAuthChecked(true);
          },
        );
        unsubscribe = () => listener.subscription.unsubscribe();
      })
      .catch(() => {
        if (!active) return;
        setHasSession(false);
        setAuthChecked(true);
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const [allItems, allTags] = await Promise.all([
        getAllItemsAdmin(),
        getTags(),
      ]);
      setItems(allItems);
      setTags(allTags);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load admin data.",
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authChecked && hasSession) {
      void loadAdminData();
    }
  }, [authChecked, hasSession, loadAdminData]);

  const activeItemsByCategory = useMemo(() => {
    const grouped: Record<Category, Item[]> = {
      salon: [],
      makeup: [],
      jewellery: [],
    };
    for (const item of items) {
      if (!item.archived) {
        grouped[item.category].push(item);
      }
    }
    return grouped;
  }, [items]);

  const archivedItems = useMemo(
    () => items.filter((item) => item.archived),
    [items],
  );

  const tagUsageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (item.archived) continue;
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
      salon: maxOrder(activeItemsByCategory.salon),
      makeup: maxOrder(activeItemsByCategory.makeup),
      jewellery: maxOrder(activeItemsByCategory.jewellery),
    };
  }, [activeItemsByCategory]);

  async function handleLogout(): Promise<void> {
    const supabase = await getAdminSupabase();
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  }

  async function handleSaveItem(nextItem: Item): Promise<void> {
    const saved = await saveItem(nextItem);
    const [freshItems, freshTags] = await Promise.all([
      getAllItemsAdmin(),
      getTags(),
    ]);
    setItems(freshItems);
    setTags(freshTags);
    setActiveTab(saved.archived ? "archived" : saved.category);
    setEditingItem(null);
    setIsAddModalOpen(false);
    setStatusBanner({
      type: "success",
      text: `Saved "${saved.name}".`,
    });
  }

  async function handleConfirmArchive(): Promise<void> {
    if (!archiveTarget) return;
    setBusyActionId(archiveTarget.id);
    try {
      await archiveItem(archiveTarget.id);
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === archiveTarget.id ? { ...entry, archived: true } : entry,
        ),
      );
      setStatusBanner({
        type: "success",
        text: `Moved "${archiveTarget.name}" to Archived.`,
      });
      setArchiveTarget(null);
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not archive item.",
      });
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleRestoreItem(item: Item): Promise<void> {
    setBusyActionId(item.id);
    try {
      await restoreItem(item.id);
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, archived: false } : entry,
        ),
      );
      setStatusBanner({
        type: "success",
        text: `Restored "${item.name}" to ${CATEGORY_LABELS[item.category]}.`,
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not restore item.",
      });
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleConfirmPermanentDelete(): Promise<void> {
    if (!permanentDeleteTarget) return;
    setBusyActionId(permanentDeleteTarget.id);
    try {
      await deleteItemPermanently(permanentDeleteTarget);
      setItems((prev) =>
        prev.filter((entry) => entry.id !== permanentDeleteTarget.id),
      );
      setStatusBanner({
        type: "success",
        text: `Permanently deleted "${permanentDeleteTarget.name}".`,
      });
      setPermanentDeleteTarget(null);
    } catch (err) {
      setStatusBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not permanently delete item.",
      });
    } finally {
      setBusyActionId(null);
    }
  }

  async function moveCategoryItem(
    category: Category,
    fromIndex: number,
    toIndex: number,
  ): Promise<void> {
    const list = activeItemsByCategory[category];
    if (toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) {
      return;
    }

    const reordered = [...list];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    const orderedIds = reordered.map((entry) => entry.id);

    const orderById = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderById.set(id, idx + 1));

    const previousItems = items;
    setItems((prev) =>
      [...prev]
        .map((entry) => {
          const nextOrder = orderById.get(entry.id);
          return nextOrder !== undefined
            ? { ...entry, order: nextOrder }
            : entry;
        })
        .sort(
          (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt),
        ),
    );

    try {
      await reorderItems(orderedIds);
    } catch (err) {
      setItems(previousItems);
      setStatusBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not reorder items.",
      });
    }
  }

  async function handleAddTagSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setTagError(null);
    setTagBusy(true);
    try {
      const nextTags = await addTag(newTagInput);
      setTags(nextTags);
      setStatusBanner({
        type: "success",
        text: `Added tag "${newTagInput.trim()}".`,
      });
      setNewTagInput("");
    } catch (err) {
      setTagError(err instanceof Error ? err.message : "Could not add tag.");
    } finally {
      setTagBusy(false);
    }
  }

  function requestRenameTagConfirm(oldTag: string): void {
    setTagError(null);
    const trimmed = draftTagName.trim();
    if (!trimmed) {
      setTagError("Tag name cannot be empty.");
      return;
    }
    if (trimmed === oldTag) {
      setEditingTag(null);
      return;
    }
    const conflict = tags.find(
      (tag) =>
        tag.toLowerCase() === trimmed.toLowerCase() &&
        tag.toLowerCase() !== oldTag.toLowerCase(),
    );
    if (conflict) {
      setTagError(`Tag "${conflict}" already exists.`);
      return;
    }
    setRenameTagConfirm({ oldName: oldTag, newName: trimmed });
  }

  async function handleConfirmRenameTag(): Promise<void> {
    if (!renameTagConfirm) return;
    setTagBusy(true);
    setTagError(null);
    try {
      await renameTag(renameTagConfirm.oldName, renameTagConfirm.newName);
      const [freshItems, freshTags] = await Promise.all([
        getAllItemsAdmin(),
        getTags(),
      ]);
      setItems(freshItems);
      setTags(freshTags);
      setEditingTag(null);
      setStatusBanner({
        type: "success",
        text: `Renamed tag "${renameTagConfirm.oldName}" to "${renameTagConfirm.newName}".`,
      });
      setRenameTagConfirm(null);
    } catch (err) {
      setTagError(err instanceof Error ? err.message : "Could not rename tag.");
      setRenameTagConfirm(null);
    } finally {
      setTagBusy(false);
    }
  }

  async function handleConfirmDeleteTag(): Promise<void> {
    if (!deleteTagTarget) return;
    setTagBusy(true);
    setTagError(null);
    try {
      await deleteTag(deleteTagTarget);
      const [freshItems, freshTags] = await Promise.all([
        getAllItemsAdmin(),
        getTags(),
      ]);
      setItems(freshItems);
      setTags(freshTags);
      setStatusBanner({
        type: "success",
        text: `Deleted tag "${deleteTagTarget}".`,
      });
      setDeleteTagTarget(null);
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not delete tag.",
      });
    } finally {
      setTagBusy(false);
    }
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-12 lg:px-10">
          <div className="animate-pulse space-y-6">
            <div className="h-10 w-64 bg-[#f5e9e4]" />
            <div className="h-12 w-full bg-[#f5e9e4]" />
            <div className="h-32 w-full bg-[#f5e9e4]" />
          </div>
        </main>
      </div>
    );
  }

  if (!hasSession) {
    return <Navigate to="/login" replace />;
  }

  const activeCategory: Category | null =
    activeTab === "salon" ||
    activeTab === "makeup" ||
    activeTab === "jewellery"
      ? activeTab
      : null;
  const activeCategoryItems = activeCategory
    ? activeItemsByCategory[activeCategory]
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
      <header className="border-b border-[#d6ad91]/40 bg-[#fff9f5]/95">
        <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <img
              src={logoImg}
              alt="Dnyana’s Studio & Academy"
              className="h-11 w-11 rounded-full border border-[#d6ad91] object-cover"
            />
            <span className="text-[11px] font-medium uppercase leading-[1.15] tracking-[0.18em] text-[#302126]">
              Dnyana&rsquo;s
              <br />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            {PUBLIC_SITE_URL && (
              <a
                href={PUBLIC_SITE_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 border border-[#d6ad91] px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#762f40] transition-colors hover:bg-[#f5e9e4]"
              >
                View live site
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-10 items-center gap-1.5 border border-[#d6ad91]/60 px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#302126]/75 transition-colors hover:border-[#762f40] hover:text-[#762f40]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-10 sm:py-12 lg:px-10">
        <div className="border-b border-[#d6ad91]/40 pb-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[#a85d70]">
            Studio Management
          </p>
          <h1 className="mt-2 font-heading text-4xl text-[#762f40] sm:text-5xl">
            Catalogue Admin
          </h1>
          <p className="mt-2 text-xs text-[#302126]/65">
            Changes save directly to Supabase and update the public catalogue immediately.
          </p>
        </div>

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
                  : tab.value === "archived"
                    ? archivedItems.length
                    : activeItemsByCategory[tab.value].length;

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

          {activeCategory && (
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

        {loadingData ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="flex animate-pulse items-center gap-4 border border-[#d6ad91]/40 bg-[#fff9f5] p-4"
              >
                <div className="h-20 w-16 shrink-0 bg-[#f5e9e4]" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-5 w-48 bg-[#f5e9e4]" />
                  <div className="h-3.5 w-32 bg-[#f5e9e4]" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="my-10 border border-[#d6ad91]/60 bg-[#f5e9e4]/45 px-6 py-12 text-center"
          >
            <p className="font-heading text-3xl text-[#762f40]">
              Unable to load catalogue data
            </p>
            <p className="mt-2 text-xs text-[#302126]/65">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadAdminData()}
              className="mt-5 inline-flex h-10 items-center gap-2 bg-[#762f40] px-6 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] hover:bg-[#a85d70]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : activeTab === "tags" ? (
          <section aria-label="Manage tags" className="mt-6 space-y-6">
            <div>
              <p className="text-xs leading-6 text-[#302126]/65">
                Manage tags in the database. Renaming or deleting updates all items globally.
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
                  disabled={tagBusy}
                  className="inline-flex h-11 items-center justify-center gap-2 bg-[#762f40] px-6 text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70] disabled:opacity-50"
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
                            requestRenameTagConfirm(tag);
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
                            disabled={tagBusy}
                            className="inline-flex h-10 items-center gap-1.5 bg-[#762f40] px-4 text-[10px] font-medium uppercase tracking-[0.14em] text-[#fff9f5] hover:bg-[#a85d70] disabled:opacity-50"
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
                              {count} {count === 1 ? "active item" : "active items"}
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
        ) : activeTab === "archived" ? (
          <section aria-label="Archived items" className="mt-6">
            <p className="text-xs text-[#302126]/55">
              Archived items are hidden from the public catalogue. Restore them to make them visible again, or delete permanently.
            </p>

            {archivedItems.length === 0 ? (
              <div className="mt-6 border border-[#d6ad91]/50 bg-[#f5e9e4]/40 px-6 py-14 text-center">
                <p className="font-heading text-3xl text-[#762f40]">
                  No archived items
                </p>
                <p className="mt-2 text-xs text-[#302126]/65">
                  Items you delete from Salon, Makeup, or Jewellery appear here.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {archivedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 border border-[#d6ad91]/50 bg-[#fff9f5] p-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                      <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#f5e9e4]">
                        {item.images[0] && (
                          <img
                            src={getThumbnailUrl(item.images[0])}
                            alt={item.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#a85d70]">
                          {CATEGORY_LABELS[item.category]}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h2 className="font-heading text-2xl text-[#762f40]">
                            {item.name}
                          </h2>
                          <span className="text-sm font-semibold tabular-nums text-[#302126]">
                            ₹{item.price.toLocaleString("en-IN")}
                          </span>
                        </div>

                        {item.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-[#f5e9e4] px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#302126]/75"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#d6ad91]/25 pt-3 md:border-t-0 md:pt-0">
                      <button
                        type="button"
                        disabled={busyActionId === item.id}
                        onClick={() => void handleRestoreItem(item)}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#d6ad91] px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#762f40] transition-colors hover:bg-[#f5e9e4] disabled:opacity-50"
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" />
                        Restore
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === item.id}
                        onClick={() => setPermanentDeleteTarget(item)}
                        className="inline-flex h-9 items-center gap-1.5 border border-red-200 px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete permanently
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            <p className="mt-4 text-xs text-[#302126]/55">
              Drag rows or use the up/down arrows to set the display order on the public {activeCategory} page.
            </p>

            {activeCategoryItems.length === 0 ? (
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
                {activeCategoryItems.map((item, idx) => (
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
                      const fromIdx = activeCategoryItems.findIndex(
                        (x) => x.id === draggedId,
                      );
                      if (fromIdx >= 0) {
                        void moveCategoryItem(activeCategory, fromIdx, idx);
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
                            void moveCategoryItem(activeCategory, idx, idx - 1)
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
                            void moveCategoryItem(activeCategory, idx, idx + 1)
                          }
                          disabled={idx === activeCategoryItems.length - 1}
                          aria-label={`Move ${item.name} down`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#302126]/65 hover:bg-[#f5e9e4] disabled:opacity-25"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#f5e9e4]">
                        {item.images[0] && (
                          <img
                            src={getThumbnailUrl(item.images[0])}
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
                        onClick={() => setArchiveTarget(item)}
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

      {archiveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={() => setArchiveTarget(null)}
            className="fixed inset-0 bg-[#302126]/50 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm item archive"
            className="relative z-10 w-full max-w-md border border-[#d6ad91]/60 bg-[#fff9f5] p-6 shadow-2xl"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#a85d70]">
              Confirm deletion
            </p>
            <h2 className="mt-2 font-heading text-3xl text-[#762f40]">
              Archive &ldquo;{archiveTarget.name}&rdquo;?
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#302126]/70">
              This hides the item from the public catalogue and moves it to the Archived tab, where you can restore or permanently delete it later.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setArchiveTarget(null)}
                className="h-10 border border-[#d6ad91] px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#302126] hover:bg-[#f5e9e4]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyActionId === archiveTarget.id}
                onClick={() => void handleConfirmArchive()}
                className="h-10 bg-red-700 px-5 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-red-800 disabled:opacity-50"
              >
                {busyActionId === archiveTarget.id ? "Archiving..." : "Delete item"}
              </button>
            </div>
          </div>
        </div>
      )}

      {permanentDeleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={() => setPermanentDeleteTarget(null)}
            className="fixed inset-0 bg-[#302126]/50 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm permanent deletion"
            className="relative z-10 w-full max-w-md border border-[#d6ad91]/60 bg-[#fff9f5] p-6 shadow-2xl"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-red-700">
              Permanent deletion
            </p>
            <h2 className="mt-2 font-heading text-3xl text-[#762f40]">
              Delete &ldquo;{permanentDeleteTarget.name}&rdquo; permanently?
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#302126]/70">
              This permanently removes the item and its uploaded images from Supabase. This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPermanentDeleteTarget(null)}
                className="h-10 border border-[#d6ad91] px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#302126] hover:bg-[#f5e9e4]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyActionId === permanentDeleteTarget.id}
                onClick={() => void handleConfirmPermanentDelete()}
                className="h-10 bg-red-700 px-5 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-red-800 disabled:opacity-50"
              >
                {busyActionId === permanentDeleteTarget.id
                  ? "Deleting..."
                  : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}

      {renameTagConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={() => setRenameTagConfirm(null)}
            className="fixed inset-0 bg-[#302126]/50 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm tag rename"
            className="relative z-10 w-full max-w-md border border-[#d6ad91]/60 bg-[#fff9f5] p-6 shadow-2xl"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#a85d70]">
              Confirm tag rename
            </p>
            <h2 className="mt-2 font-heading text-3xl text-[#762f40]">
              Rename &ldquo;{renameTagConfirm.oldName}&rdquo; to &ldquo;
              {renameTagConfirm.newName}&rdquo;?
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#302126]/70">
              This updates the tag name across all catalogue items in Supabase.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRenameTagConfirm(null)}
                className="h-10 border border-[#d6ad91] px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-[#302126] hover:bg-[#f5e9e4]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={tagBusy}
                onClick={() => void handleConfirmRenameTag()}
                className="h-10 bg-[#762f40] px-5 text-[10px] font-medium uppercase tracking-[0.15em] text-[#fff9f5] hover:bg-[#a85d70] disabled:opacity-50"
              >
                {tagBusy ? "Renaming..." : "Confirm rename"}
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
                disabled={tagBusy}
                onClick={() => void handleConfirmDeleteTag()}
                className="h-10 bg-red-700 px-5 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-red-800 disabled:opacity-50"
              >
                {tagBusy ? "Deleting..." : "Delete tag"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
