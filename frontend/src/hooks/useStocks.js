import { useQuery } from "@tanstack/react-query";
import { stocksApi, marketApi, watchlistApi } from "../api";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useStockSearch(query) {
  const enabled = !!query && query.length > 0;
  return useQuery({
    queryKey: ["search", query],
    queryFn: () => stocksApi.search(query, 8),
    enabled,
    staleTime: 60_000,
  });
}

export function useStockQuote(symbol) {
  return useQuery({
    queryKey: ["quote", symbol],
    queryFn: () => stocksApi.quote(symbol),
    enabled: !!symbol,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function useStockHistory(symbol, range) {
  return useQuery({
    queryKey: ["history", symbol, range],
    queryFn: () => stocksApi.history(symbol, range),
    enabled: !!symbol && !!range,
    staleTime: 60_000,
  });
}

export function useTrending() {
  return useQuery({
    queryKey: ["trending"],
    queryFn: () => marketApi.trending(),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}

export function useMarketOverview() {
  return useQuery({
    queryKey: ["overview"],
    queryFn: () => marketApi.overview(),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}

export function useWatchlist() {
  return useQuery({
    queryKey: ["watchlist"],
    queryFn: () => watchlistApi.list(),
    staleTime: 30_000,
  });
}

export function useAddToWatchlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ symbol, name }) => watchlistApi.add(symbol, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
  });
}

export function useRemoveFromWatchlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ symbol }) => watchlistApi.remove(symbol),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
  });
}
