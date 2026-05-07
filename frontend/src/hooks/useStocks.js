import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { stocksApi, marketApi, watchlistApi, portfolioApi } from "../api";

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

export function useStockInsights(symbol) {
  return useQuery({
    queryKey: ["insights", symbol],
    queryFn: () => stocksApi.insights(symbol),
    enabled: !!symbol,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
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

export function usePortfolio() {
  return useQuery({
    queryKey: ["portfolio"],
    queryFn: () => portfolioApi.summary(),
    staleTime: 30_000,
    refetchInterval: 120_000,
  });
}

export function useAddPosition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => portfolioApi.add(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portfolio"] }),
  });
}

export function useRemovePosition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => portfolioApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portfolio"] }),
  });
}
