"use client";

import { useQuery } from "@tanstack/react-query";
import {
  searchControllerSearch,
  getSearchControllerSearchQueryKey,
} from "@/lib/api/generated/search/search";
import { unwrapArray } from "@/lib/api/unwrap";
import type { SearchControllerSearchParams } from "@/lib/api/generated/model";

export interface SearchResultItem {
  id: string;
  type: string;
  title: string;
  description?: string;
  siteId?: string;
}

export function useSearch(params: SearchControllerSearchParams | null) {
  const queryKey = getSearchControllerSearchQueryKey(params ?? { q: "" });

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      if (!params?.q || params.q.trim().length === 0) return [];
      const res = await searchControllerSearch(params);
      return unwrapArray<SearchResultItem>(res);
    },
    enabled: !!params?.q && params.q.trim().length > 0,
    staleTime: 10_000,
  });

  return {
    results: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
  };
}

export default useSearch;
