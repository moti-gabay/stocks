import client from "./client";

export const stocksApi = {
  search: async (q, limit = 8) => {
    const { data } = await client.get("/stocks/search", { params: { q, limit } });
    return data;
  },
  quote: async (symbol) => {
    const { data } = await client.get(`/stocks/${encodeURIComponent(symbol)}`);
    return data;
  },
  history: async (symbol, range = "1M") => {
    const { data } = await client.get(`/stocks/${encodeURIComponent(symbol)}/history`, {
      params: { range },
    });
    return data;
  },
  insights: async (symbol) => {
    const { data } = await client.get(
      `/stocks/${encodeURIComponent(symbol)}/insights`,
    );
    return data;
  },
};

export const marketApi = {
  trending: async () => {
    const { data } = await client.get("/market/trending");
    return data;
  },
  overview: async () => {
    const { data } = await client.get("/market/overview");
    return data;
  },
};

export const watchlistApi = {
  list: async () => {
    const { data } = await client.get("/watchlist");
    return data;
  },
  add: async (symbol, companyName) => {
    const { data } = await client.post("/watchlist", {
      symbol,
      company_name: companyName,
    });
    return data;
  },
  remove: async (symbol) => {
    const { data } = await client.delete(`/watchlist/${encodeURIComponent(symbol)}`);
    return data;
  },
};

export const portfolioApi = {
  summary: async () => {
    const { data } = await client.get("/portfolio");
    return data;
  },
  add: async (payload) => {
    const { data } = await client.post("/portfolio", payload);
    return data;
  },
  remove: async (positionId) => {
    const { data } = await client.delete(
      `/portfolio/${encodeURIComponent(positionId)}`,
    );
    return data;
  },
};
