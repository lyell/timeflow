import type {
  RawSP500Data,
  SP500Data,
  ProcessedStockData,
} from '../types/sp500';

export async function loadSP500Data(): Promise<SP500Data> {
  // Fetch JSON from public folder
  const response = await fetch('/sp500_1year.json');
  if (!response.ok) {
    throw new Error(`Failed to load S&P 500 data: ${response.statusText}`);
  }

  const rawData: RawSP500Data = await response.json();

  // Extract dates from first stock as canonical list (all stocks should have same dates)
  const firstStock = Object.values(rawData.stocks)[0];
  if (!firstStock) {
    throw new Error('No stock data found in file');
  }

  const dates = firstStock.data.map((record) => record.date);

  // Process each stock
  const stocks: ProcessedStockData[] = [];

  Object.entries(rawData.stocks).forEach(([ticker, stockData]) => {
    const records = stockData.data;

    // Calculate daily % changes
    const dailyPercentChanges = records.map((record, index) => {
      if (index === 0) {
        return 0; // First day has no previous day to compare to
      }
      const prevClose = records[index - 1].close;
      const currentClose = record.close;
      return ((currentClose - prevClose) / prevClose) * 100;
    });

    // Calculate cumulative % changes from first day
    const firstClose = records[0].close;
    const cumulativePercentChanges = records.map((record) => {
      return ((record.close - firstClose) / firstClose) * 100;
    });

    stocks.push({
      ticker,
      name: stockData.name,
      sector: stockData.sector,
      dailyPercentChanges,
      cumulativePercentChanges,
    });
  });

  // Sort stocks by final cumulative % change (most positive to most negative)
  // This puts green (positive) stocks at the top and red (negative) at the bottom
  stocks.sort((a, b) => {
    const finalChangeA = a.cumulativePercentChanges[a.cumulativePercentChanges.length - 1];
    const finalChangeB = b.cumulativePercentChanges[b.cumulativePercentChanges.length - 1];
    return finalChangeB - finalChangeA; // Reversed: best to worst
  });

  return {
    dates,
    stocks,
  };
}
