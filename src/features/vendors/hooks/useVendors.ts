/**
 * @file useVendors.ts
 * @description Feature hook wrapping generated Vendor API operations.
 * Provides typed list query, create mutation, and update mutation with automatic cache invalidation
 * and feedback toasts. Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useVendorsControllerFindAll,
  useVendorsControllerCreate,
  useVendorsControllerUpdate,
  useVendorsControllerCreateContact,
  useVendorsControllerGetContacts,
  useVendorsControllerRemoveContact,
  getVendorsControllerFindAllQueryKey,
  getVendorsControllerGetContactsQueryKey,
} from "@/lib/api/generated/vendors/vendors";
import type {
  CreateVendorDto,
  UpdateVendorDto,
  CreateVendorContactDto,
} from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import { countFromPage } from "@/lib/api/counts";
import type { Vendor } from "../types";

export function useVendorContacts(vendorId: string) {
  const queryClient = useQueryClient();
  const contactsKey = getVendorsControllerGetContactsQueryKey(vendorId);

  const contactsQuery = useVendorsControllerGetContacts(vendorId, {
    query: { enabled: !!vendorId },
  });

  const contacts = unwrapArray(contactsQuery.data);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: contactsKey });

  const createContactMutation = useVendorsControllerCreateContact({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Contact added");
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : "Failed to add contact";
        toast.error(msg);
      },
    },
  });

  const removeContactMutation = useVendorsControllerRemoveContact({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Contact removed");
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : "Failed to remove contact";
        toast.error(msg);
      },
    },
  });

  return {
    contacts,
    isLoading: contactsQuery.isLoading,
    isError: contactsQuery.isError,
    error: contactsQuery.error,
    addContact: (dto: CreateVendorContactDto) =>
      createContactMutation.mutateAsync({ id: vendorId, data: dto }),
    isAdding: createContactMutation.isPending,
    removeContact: (contactId: string) =>
      removeContactMutation.mutate({ id: vendorId, contactId }),
    isRemoving: removeContactMutation.isPending,
  };
}

export function useVendors(params?: { page?: number; pageSize?: number }) {
  const queryClient = useQueryClient();
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 25;

  // Callers that pass no params (pickers) keep the server defaults.
  const query = useVendorsControllerFindAll(
    params ? { page: String(page), pageSize: String(pageSize) } : undefined,
    { query: { placeholderData: (previousData) => previousData } }
  );

  const createMutation = useVendorsControllerCreate();
  const updateMutation = useVendorsControllerUpdate();

  // Normalize response using centralized unwrapArray helper
  const vendors = unwrapArray<Vendor>(query.data);
  // Exact total from meta.total (FIX-CAP-3); never the length of a capped page.
  const count = countFromPage(query.data, vendors.length, page, pageSize);

  const createVendor = async (input: CreateVendorDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: input });
      await queryClient.invalidateQueries({
        queryKey: getVendorsControllerFindAllQueryKey(),
      });
      toast.success("Vendor created successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create vendor";
      toast.error(message);
      throw err;
    }
  };

  const updateVendor = async (id: string, input: UpdateVendorDto) => {
    try {
      const result = await updateMutation.mutateAsync({ id, data: input });
      await queryClient.invalidateQueries({
        queryKey: getVendorsControllerFindAllQueryKey(),
      });
      toast.success("Vendor updated successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update vendor";
      toast.error(message);
      throw err;
    }
  };

  return {
    vendors,
    total: count.value,
    totalIsLowerBound: count.kind === "atLeast",
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createVendor,
    isCreating: createMutation.isPending,
    updateVendor,
    isUpdating: updateMutation.isPending,
  };
}

export default useVendors;
