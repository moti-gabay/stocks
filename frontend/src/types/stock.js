/**
 * @typedef {Object} Quote
 * @property {string} symbol
 * @property {string} name
 * @property {string=} exchange
 * @property {string=} currency
 * @property {number} price
 * @property {number} change
 * @property {number} change_percent
 * @property {number=} previous_close
 * @property {number=} open
 * @property {number=} day_high
 * @property {number=} day_low
 * @property {number=} volume
 * @property {number=} market_cap
 * @property {number=} pe_ratio
 * @property {number=} eps
 * @property {number=} dividend_yield
 * @property {number=} beta
 * @property {number=} week52_high
 * @property {number=} week52_low
 * @property {string=} sector
 * @property {string=} industry
 * @property {string=} description
 * @property {string=} website
 */

/**
 * @typedef {Object} Candle
 * @property {string} date
 * @property {number} open
 * @property {number} high
 * @property {number} low
 * @property {number} close
 * @property {number} volume
 */

/**
 * @typedef {Object} HistoryResponse
 * @property {string} symbol
 * @property {string} range
 * @property {string} interval
 * @property {Candle[]} candles
 */

/**
 * @typedef {Object} TrendingItem
 * @property {string} symbol
 * @property {string} name
 * @property {number} price
 * @property {number} change
 * @property {number} change_percent
 * @property {number=} volume
 * @property {number[]} sparkline
 */

/**
 * @typedef {{ gainers: TrendingItem[], losers: TrendingItem[], active: TrendingItem[] }} MarketTrending
 */

/**
 * @typedef {Object} IndexQuote
 * @property {string} symbol
 * @property {string} name
 * @property {number} price
 * @property {number} change
 * @property {number} change_percent
 * @property {number[]} sparkline
 */

/**
 * @typedef {Object} WatchlistItem
 * @property {string} id
 * @property {string} symbol
 * @property {string} company_name
 * @property {string} added_at
 */

/**
 * @typedef {Object} SearchResult
 * @property {string} symbol
 * @property {string} name
 * @property {string=} exchange
 * @property {string=} type
 */

export const TIMEFRAMES = ["1D", "1W", "1M", "6M", "1Y", "5Y"];
