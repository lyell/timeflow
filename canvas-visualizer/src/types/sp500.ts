export type ColorTheme = 'red-green' | 'blue-yellow' | 'purple-cyan' | 'monochrome';
export type CalculationType = 'daily' | 'cumulative';

export interface RawStockRecord {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface RawStockData {
  name: string;
  sector: string;
  data: RawStockRecord[];
}

export interface RawSP500Data {
  type: string;
  start_date: string;
  end_date: string;
  total_stocks: number;
  fetched_at: string;
  stocks: Record<string, RawStockData>;
}

export interface ProcessedStockData {
  ticker: string;
  name: string;
  sector: string;
  dailyPercentChanges: number[];
  cumulativePercentChanges: number[];
  dailyPercentChangesSmoothed: number[];
  cumulativePercentChangesSmoothed: number[];
}

export interface SP500Data {
  dates: string[];
  stocks: ProcessedStockData[];
}

export interface ThemeConfig {
  hueStart: number;
  hueEnd: number;
  saturation: number;
  lightness: number;
}
