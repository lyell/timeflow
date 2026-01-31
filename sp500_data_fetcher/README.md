# S&P 500 Data Fetcher

A Python utility to fetch historical daily price and volume data for the S&P 500 and other securities. Outputs data as JSON for easy consumption by TypeScript/Node.js applications.

## Features

- **Single or bulk data**: Fetch data for individual securities or all S&P 500 stocks at once
- **Multiple time ranges**: Preset periods (1yr, 2yr, 5yr, 10yr, max) or custom date ranges
- **JSON output**: Structured JSON format with metadata and OHLCV data
- **Flexible ticker support**: Works with S&P 500 (^GSPC) or any other ticker symbol
- **Constituent caching**: Automatically fetches and caches the current list of S&P 500 constituents, with option to refresh
- **File or stdout**: Save to file or print to console
- **No API keys required**: Uses yfinance to fetch data from Yahoo Finance

## Installation

```bash
pip install -r requirements.txt
```

## Usage

### Basic Usage (Last 1 Year of S&P 500 Data)

```bash
python fetch_sp500_data.py --period 1y
```

### Preset Time Periods

```bash
# 2-year history
python fetch_sp500_data.py --period 2y

# 5-year history
python fetch_sp500_data.py --period 5y

# 10-year history
python fetch_sp500_data.py --period 10y

# All available data (max)
python fetch_sp500_data.py --period max
```

### Custom Date Range

```bash
# Specific date range
python fetch_sp500_data.py --start-date 2020-01-01 --end-date 2023-12-31

# From start date to today
python fetch_sp500_data.py --start-date 2022-06-15

# From 1 year ago to specific date
python fetch_sp500_data.py --end-date 2024-12-31
```

### Different Securities

```bash
# Apple stock, last 2 years
python fetch_sp500_data.py --ticker AAPL --period 2y

# Microsoft stock, specific range
python fetch_sp500_data.py --ticker MSFT --start-date 2023-01-01 --end-date 2024-01-01
```

### Save to File

```bash
# Save to JSON file
python fetch_sp500_data.py --period 1y --output sp500_1year.json

# Save with custom ticker
python fetch_sp500_data.py --ticker AAPL --period 5y --output aapl_5year.json
```

### Fetch All S&P 500 Stocks

```bash
# Fetch all S&P 500 constituent stocks for 1 year
python fetch_sp500_data.py --all-sp500-stocks --period 1y --output sp500_all_1year.json

# Fetch all stocks for 5 years
python fetch_sp500_data.py --all-sp500-stocks --period 5y --output sp500_all_5year.json

# Custom date range for all stocks
python fetch_sp500_data.py --all-sp500-stocks --start-date 2023-01-01 --end-date 2024-12-31 --output sp500_all_2years.json

# Refresh the constituent list (fetch fresh from Wikipedia) then fetch all stocks
python fetch_sp500_data.py --all-sp500-stocks --refresh-constituents --period 1y --output sp500_all_fresh.json
```

**Note**: Fetching all 500+ stocks can take 15-30 minutes depending on network speed and date range.

## Output Format

### Single Ticker Format

The JSON output includes metadata and historical data:

```json
{
  "metadata": {
    "ticker": "^GSPC",
    "name": "S&P 500 Index",
    "start_date": "2024-01-25",
    "end_date": "2025-01-25",
    "records_count": 252,
    "fetched_at": "2025-01-25T10:30:45.123456"
  },
  "data": [
    {
      "date": "2024-01-25",
      "open": 4865.95,
      "high": 4875.50,
      "low": 4860.12,
      "close": 4872.35,
      "volume": 2150000000
    },
    {
      "date": "2024-01-26",
      "open": 4873.00,
      "high": 4885.75,
      "low": 4870.00,
      "close": 4880.45,
      "volume": 2200000000
    }
  ]
}
```

### Multi-Stock Format (All S&P 500)

When using `--all-sp500-stocks`, the output includes data for all constituent stocks:

```json
{
  "metadata": {
    "type": "multi_stock",
    "start_date": "2024-01-25",
    "end_date": "2025-01-25",
    "total_stocks": 503,
    "fetched_at": "2025-01-25T10:30:45.123456"
  },
  "stocks": {
    "AAPL": {
      "name": "Apple Inc.",
      "sector": "Information Technology",
      "data": [
        {
          "date": "2024-01-25",
          "open": 185.50,
          "high": 186.75,
          "low": 184.25,
          "close": 186.10,
          "volume": 52341200
        },
        {
          "date": "2024-01-26",
          "open": 186.25,
          "high": 188.50,
          "low": 186.10,
          "close": 188.30,
          "volume": 48923400
        }
      ]
    },
    "MSFT": {
      "name": "Microsoft Corporation",
      "sector": "Information Technology",
      "data": [
        ...
      ]
    },
    ...
  }
}
```

## Using Output in TypeScript/Node.js

### Single Ticker Format

```typescript
import * as fs from 'fs';

interface PriceRecord {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface SingleStockData {
  metadata: {
    ticker: string;
    name: string;
    start_date: string;
    end_date: string;
    records_count: number;
    fetched_at: string;
  };
  data: PriceRecord[];
}

const data: SingleStockData = JSON.parse(fs.readFileSync('sp500_1year.json', 'utf-8'));

// Access data
console.log(`Ticker: ${data.metadata.ticker}`);
console.log(`Records: ${data.metadata.records_count}`);

// Iterate through price data
data.data.forEach(record => {
  console.log(`${record.date}: Close=${record.close}, Volume=${record.volume}`);
});

// Look up price for a specific date
const targetDate = '2024-06-15';
const record = data.data.find(r => r.date === targetDate);
if (record) {
  console.log(`On ${targetDate}, S&P 500 closed at ${record.close}`);
}
```

### Multi-Stock Format (All S&P 500)

```typescript
import * as fs from 'fs';

interface PriceRecord {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface StockInfo {
  name: string;
  sector: string;
  data: PriceRecord[];
}

interface MultiStockData {
  metadata: {
    type: string;
    start_date: string;
    end_date: string;
    total_stocks: number;
    fetched_at: string;
  };
  stocks: {
    [ticker: string]: StockInfo;
  };
}

const data: MultiStockData = JSON.parse(fs.readFileSync('sp500_all_1year.json', 'utf-8'));

// Access metadata
console.log(`Fetched ${data.metadata.total_stocks} stocks`);
console.log(`Date range: ${data.metadata.start_date} to ${data.metadata.end_date}`);

// Get data for a specific stock
const aaplData = data.stocks['AAPL'];
if (aaplData) {
  console.log(`${aaplData.name} (${aaplData.sector})`);
  const lastRecord = aaplData.data[aaplData.data.length - 1];
  console.log(`Latest close: ${lastRecord.close} on ${lastRecord.date}`);
}

// Iterate through all stocks
Object.entries(data.stocks).forEach(([ticker, stockInfo]) => {
  const avgClose = stockInfo.data.reduce((sum, r) => sum + r.close, 0) / stockInfo.data.length;
  console.log(`${ticker}: avg close = ${avgClose.toFixed(2)}`);
});

// Find all stocks in a specific sector
const techStocks = Object.entries(data.stocks).filter(
  ([_, info]) => info.sector === 'Information Technology'
);
console.log(`Found ${techStocks.length} tech stocks`);

// Look up a price for a specific date across multiple stocks
const targetDate = '2024-06-15';
const pricesOnDate = Object.entries(data.stocks)
  .map(([ticker, info]) => ({
    ticker,
    price: info.data.find(r => r.date === targetDate)?.close
  }))
  .filter(p => p.price !== undefined);
console.log(`${pricesOnDate.length} stocks have data for ${targetDate}`);
```

## Command-Line Help

```bash
python fetch_sp500_data.py --help
```

## Requirements

- Python 3.8+
- yfinance
- pandas
- requests

## Data Source

Data is fetched from Yahoo Finance via the yfinance library.

## Notes

- The script uses trading days only (weekends and market holidays are excluded)
- All prices are in USD
- Volume represents the trading volume
- If no data is found for the specified date range, the script will raise an error
- When using `--all-sp500-stocks`, the S&P 500 constituent list is automatically cached in `sp500_constituents.json` for faster subsequent runs
- The constituent list is fetched from Wikipedia, so an internet connection is required for the first run or when using `--refresh-constituents`
- Fetching 500+ stocks can be time-consuming (15-30 minutes depending on network and date range); monitor progress via stderr output
