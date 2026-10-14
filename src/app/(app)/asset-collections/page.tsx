"use client";

import React, { Suspense, useState } from "react";
import { FolderOpen, Plus, Pencil, Trash2, Package, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { useAssetCollections } from "@/features/asset-collections/hooks/useAssetCollections";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import type { AssetCollectionsControllerFindAll200Item } from "@/lib/api/generated/model";

/* ─── Schemas ─────────────────────────────────────────────── */

const collectionSchema = z.object({
  name: z.string().min(1, "Name required").max(255, "Max 255 characters"),
});

const addItemSchema = z.object({
  assetId: z.string().min(1, "Asset ID required"),
});

type CollectionFormValues = z.infer<typeof collectionSchema>;
type AddItemFormValues = z.infer<typeof addItemSchema>;

/* ─── Collection dialog ───────────────────────────────────── */

interface CollectionDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  collection: AssetCollectionsControllerFindAll200Item | null;
  onSubmit: (values: CollectionFormValues) => Promise<void>;
  isSubmitting: boolean;
}

function CollectionDialog({ open, onOpenChange, collection, onSubmit, isSubmitting }: CollectionDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionSchema),
    values: collection ? { name: collection.name ?? "" } : { name: "" },
  });

  async function handleSave(values: CollectionFormValues) {
    await onSubmit(values);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{collection ? "Edit collection" : "New collection"}</DialogTitle>
          <DialogDescription>
            {collection ? "Rename this asset collection." : "Create a new named group of assets."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Name <span className="text-danger">*</span></label>
            <Input
              {...register("name")}
              placeholder="e.g. HVAC Units — Building A"
              className="h-9 text-sm"
              disabled={isSubmitting}
              maxLength={255}
              autoFocus
            />
            {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : collection ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Add asset dialog ────────────────────────────────────── */

interface AddItemDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  collectionName: string;
  onSubmit: (values: AddItemFormValues) => Promise<void>;
  isSubmitting: boolean;
}

function AddItemDialog({ open, onOpenChange, collectionName, onSubmit, isSubmitting }: AddItemDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddItemFormValues>({ resolver: zodResolver(addItemSchema) });

  async function handleSave(values: AddItemFormValues) {
    await onSubmit(values);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add asset</DialogTitle>
          <DialogDescription>Add an asset to &ldquo;{collectionName}&rdquo;.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Asset ID <span className="text-danger">*</span></label>
            <Input
              {...register("assetId")}
              placeholder="Paste asset UUID…"
              className="h-9 text-sm font-mono"
              disabled={isSubmitting}
              autoFocus
            />
            {errors.assetId && <p className="text-xs text-danger">{errors.assetId.message}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Adding…" : "Add asset"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Collection card ─────────────────────────────────────── */

interface CollectionCardProps {
  collection: AssetCollectionsControllerFindAll200Item;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddItem: () => void;
  onRemoveItem: (assetId: string) => void;
  isRemovingItem: boolean;
}

function CollectionCard({ collection, canManage, onEdit, onDelete, onAddItem, onRemoveItem, isRemovingItem }: CollectionCardProps) {
  const items = collection.items ?? [];

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-border/60">
        <FolderOpen className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{collection.name}</p>
          <p className="text-[10px] text-muted-foreground">
            {items.length} asset{items.length !== 1 ? "s" : ""}
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs gap-1"
              onClick={onAddItem}
            >
              <Plus className="h-3 w-3" />
              Add
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={onEdit}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-danger hover:text-danger"
              onClick={onDelete}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="px-4 py-3 text-xs text-muted-foreground italic">
          No assets in this collection yet.
        </div>
      ) : (
        <ul className="divide-y divide-border/40">
          {items.map((item) => (
            <li key={item.assetId} className="flex items-center gap-2.5 px-4 py-2">
              <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">
                  {item.asset?.name ?? item.assetId}
                </p>
                {item.asset?.assetTag && (
                  <p className="text-[10px] text-muted-foreground">{item.asset.assetTag}</p>
                )}
              </div>
              {item.asset?.status && (
                <Badge variant="secondary" className="text-[10px] h-4 shrink-0">
                  {item.asset.status}
                </Badge>
              )}
              {canManage && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-danger shrink-0"
                  disabled={isRemovingItem}
                  onClick={() => onRemoveItem(item.assetId ?? "")}
                  title="Remove from collection"
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

function AssetCollectionsContent() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const {
    collections,
    isLoading,
    isError,
    error,
    refetch,
    createCollection,
    isCreating,
    updateCollection,
    isUpdating,
    deleteCollection,
    addItem,
    isAddingItem,
    removeItem,
    isRemovingItem,
  } = useAssetCollections();

  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<AssetCollectionsControllerFindAll200Item | null>(null);
  const [addItemTarget, setAddItemTarget] = useState<AssetCollectionsControllerFindAll200Item | null>(null);

  const handleOpenCreate = () => {
    setEditingCollection(null);
    setCollectionDialogOpen(true);
  };

  const handleOpenEdit = (collection: AssetCollectionsControllerFindAll200Item) => {
    setEditingCollection(collection);
    setCollectionDialogOpen(true);
  };

  const handleCollectionSubmit = async (values: CollectionFormValues) => {
    if (editingCollection?.id) {
      await updateCollection(editingCollection.id, { name: values.name });
    } else {
      await createCollection({ name: values.name });
    }
    setCollectionDialogOpen(false);
  };

  const handleDelete = async (collection: AssetCollectionsControllerFindAll200Item) => {
    if (!confirm(`Delete collection "${collection.name}"? This cannot be undone.`)) return;
    if (collection.id) await deleteCollection(collection.id);
  };

  const handleAddItem = async (values: AddItemFormValues) => {
    if (!addItemTarget?.id) return;
    await addItem(addItemTarget.id, values.assetId);
    setAddItemTarget(null);
  };

  const handleRemoveItem = async (collection: AssetCollectionsControllerFindAll200Item, assetId: string) => {
    if (!collection.id) return;
    await removeItem(collection.id, assetId);
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Asset collections</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Named groups of assets for bulk operations and reporting.
          </p>
        </div>
        {canManage && (
          <Button size="sm" className="gap-1.5 shrink-0" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            New collection
          </Button>
        )}
      </div>

      {isError ? (
        <ErrorState
          title="Failed to load asset collections"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => <Skeleton key={n} className="h-24 w-full rounded-lg" />)}
        </div>
      ) : collections.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No asset collections"
          description="Create a collection to group assets for bulk management and reporting."
          actionLabel={canManage ? "New collection" : undefined}
          onAction={canManage ? handleOpenCreate : undefined}
        />
      ) : (
        <div className="space-y-3">
          {collections.map((collection) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              canManage={canManage}
              onEdit={() => handleOpenEdit(collection)}
              onDelete={() => handleDelete(collection)}
              onAddItem={() => setAddItemTarget(collection)}
              onRemoveItem={(assetId) => handleRemoveItem(collection, assetId)}
              isRemovingItem={isRemovingItem}
            />
          ))}
        </div>
      )}

      <CollectionDialog
        open={collectionDialogOpen}
        onOpenChange={setCollectionDialogOpen}
        collection={editingCollection}
        onSubmit={handleCollectionSubmit}
        isSubmitting={isCreating || isUpdating}
      />

      <AddItemDialog
        open={addItemTarget !== null}
        onOpenChange={(v) => { if (!v) setAddItemTarget(null); }}
        collectionName={addItemTarget?.name ?? ""}
        onSubmit={handleAddItem}
        isSubmitting={isAddingItem}
      />
    </div>
  );
}

export default function AssetCollectionsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3 max-w-3xl mx-auto">
          <Skeleton className="h-8 w-52" />
          {[1, 2].map((n) => <Skeleton key={n} className="h-24 w-full rounded-lg" />)}
        </div>
      }
    >
      <AssetCollectionsContent />
    </Suspense>
  );
}
