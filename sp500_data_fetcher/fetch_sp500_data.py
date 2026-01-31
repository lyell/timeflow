#!/usr/bin/env python3
"""
Fetch historical daily price and volume data for the S&P 500.
Outputs data as JSON for consumption by TypeScript/Node.js applications.
"""

import argparse
import json
import os
import sys
from datetime import datetime, timedelta
from io import StringIO
from typing import Optional

import pandas as pd
import requests
import yfinance as yf


def get_constituents_cache_path() -> str:
    """Get the path to the constituents cache file."""
    return os.path.join(os.path.dirname(__file__), "sp500_constituents.json")


def fetch_sp500_constituents() -> list[dict]:
    """
    Fetch the list of S&P 500 constituents from Wikipedia.

    Returns:
        List of dictionaries with 'ticker', 'name', and 'sector' keys
    """
    print("Fetching S&P 500 constituents from Wikipedia...", file=sys.stderr)
    try:
        url = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"

        # Use custom User-Agent to avoid 403 Forbidden
        # Pass headers through requests to pd.read_html
        headers = {
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'
        }

        # Fetch the page with requests first
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()

        # Parse the HTML content with pandas
        tables = pd.read_html(StringIO(response.text))

        # The first table contains the current constituents
        df = tables[0]

        # Extract relevant columns - handle variations in column names
        constituents = []
        for _, row in df.iterrows():
            ticker = str(row.iloc[0]).strip()  # First column is usually Symbol
            name = str(row.iloc[1]).strip() if len(row) > 1 else ""  # Second column is usually Security
            sector = str(row.iloc[2]).strip() if len(row) > 2 else ""  # Third column is usually GICS Sector

            constituents.append({"ticker": ticker, "name": name, "sector": sector})

        return constituents
    except Exception as e:
        raise ValueError(
            f"Failed to fetch S&P 500 constituents from Wikipedia: {e}. "
            "Please check your internet connection and try again."
        )


def load_constituents(refresh: bool = False) -> list[dict]:
    """
    Load S&P 500 constituents from cache or fetch from Wikipedia.

    Args:
        refresh: If True, fetch fresh data from Wikipedia instead of using cache

    Returns:
        List of dictionaries with 'ticker', 'name', and 'sector' keys
    """
    cache_path = get_constituents_cache_path()

    # If refresh is True or cache doesn't exist, fetch from web
    if refresh or not os.path.exists(cache_path):
        constituents = fetch_sp500_constituents()

        # Save to cache
        cache_data = {"fetched_at": datetime.now().isoformat(), "constituents": constituents}
        with open(cache_path, "w") as f:
            json.dump(cache_data, f, indent=2)
        print(f"Cached constituents to {cache_path}", file=sys.stderr)

        return constituents

    # Load from cache
    try:
        with open(cache_path, "r") as f:
            cache_data = json.load(f)
        print(f"Loaded {len(cache_data['constituents'])} constituents from cache", file=sys.stderr)
        return cache_data["constituents"]
    except Exception as e:
        print(f"Error loading cache: {e}. Fetching fresh data...", file=sys.stderr)
        constituents = fetch_sp500_constituents()
        cache_data = {"fetched_at": datetime.now().isoformat(), "constituents": constituents}
        with open(cache_path, "w") as f:
            json.dump(cache_data, f, indent=2)
        return constituents


def validate_date(date_string: str) -> datetime:
    """Validate and parse a date string in YYYY-MM-DD format."""
    try:
        return datetime.strptime(date_string, "%Y-%m-%d")
    except ValueError:
        raise ValueError(f"Invalid date format: {date_string}. Use YYYY-MM-DD")


def get_date_range(period: Optional[str], start_date: Optional[str], end_date: Optional[str]) -> tuple[datetime, datetime]:
    """
    Determine the date range based on period or explicit start/end dates.

    Args:
        period: Preset period like '1y', '2y', '5y', '10y', or 'max'
        start_date: Explicit start date in YYYY-MM-DD format
        end_date: Explicit end date in YYYY-MM-DD format

    Returns:
        Tuple of (start_datetime, end_datetime)
    """
    end = datetime.now()

    if period and (start_date or end_date):
        print("Warning: --period overrides --start-date and --end-date", file=sys.stderr)

    if period:
        period_lower = period.lower()
        if period_lower == "1y":
            start = end - timedelta(days=365)
        elif period_lower == "2y":
            start = end - timedelta(days=730)
        elif period_lower == "5y":
            start = end - timedelta(days=1825)
        elif period_lower == "10y":
            start = end - timedelta(days=3650)
        elif period_lower == "max":
            start = datetime(1980, 1, 1)
        else:
            raise ValueError(f"Invalid period: {period}. Use 1y, 2y, 5y, 10y, or max")
    else:
        start = validate_date(start_date) if start_date else end - timedelta(days=365)
        if end_date:
            end = validate_date(end_date)

    return start, end


def fetch_sp500_data(ticker: str, start_date: datetime, end_date: datetime) -> pd.DataFrame:
    """
    Fetch historical data for the given ticker using yfinance.

    Args:
        ticker: Stock ticker symbol (e.g., '^GSPC' for S&P 500)
        start_date: Start date for historical data
        end_date: End date for historical data

    Returns:
        DataFrame with historical OHLCV data
    """
    print(f"Fetching data for {ticker}...", file=sys.stderr)
    data = yf.download(ticker, start=start_date, end=end_date, progress=False)

    if data.empty:
        raise ValueError(f"No data found for ticker {ticker} in the specified date range")

    # Handle MultiIndex columns (from downloading multiple tickers or newer yfinance versions)
    if isinstance(data.columns, pd.MultiIndex):
        # Flatten the columns if it's a MultiIndex
        data.columns = data.columns.get_level_values(0)

    return data


def format_json_output(ticker: str, data: pd.DataFrame, start_date: datetime, end_date: datetime) -> dict:
    """
    Format the fetched data as a JSON-serializable dictionary.

    Args:
        ticker: Stock ticker symbol
        data: DataFrame with OHLCV data
        start_date: Start date of the data range
        end_date: End date of the data range

    Returns:
        Dictionary with metadata and price/volume series
    """
    # Reset index to make date a column
    data_reset = data.reset_index()

    # Convert to list of records
    records = []
    for idx, row in data_reset.iterrows():
        # Handle the date - it's usually the index
        if "Date" in row.index:
            date_value = row["Date"]
        elif hasattr(data, "index") and hasattr(data.index[idx], "strftime"):
            date_value = data.index[idx]
        else:
            # Fallback: get from original data index
            date_value = data.index[idx]

        if hasattr(date_value, "strftime"):
            date_str = date_value.strftime("%Y-%m-%d")
        else:
            date_str = str(date_value)[:10]  # Convert to string and take first 10 chars (YYYY-MM-DD)

        # Helper function to safely convert values
        def safe_float(val):
            try:
                f_val = float(val)
                return None if pd.isna(f_val) else round(f_val, 2)
            except (ValueError, TypeError):
                return None

        def safe_int(val):
            try:
                f_val = float(val)
                return None if pd.isna(f_val) else int(f_val)
            except (ValueError, TypeError):
                return None

        record = {
            "date": date_str,
            "open": safe_float(row["Open"]),
            "high": safe_float(row["High"]),
            "low": safe_float(row["Low"]),
            "close": safe_float(row["Close"]),
            "volume": safe_int(row["Volume"]),
        }
        records.append(record)

    return {
        "metadata": {
            "ticker": ticker,
            "name": f"S&P 500 Index" if ticker == "^GSPC" else ticker,
            "start_date": start_date.strftime("%Y-%m-%d"),
            "end_date": end_date.strftime("%Y-%m-%d"),
            "records_count": len(records),
            "fetched_at": datetime.now().isoformat(),
        },
        "data": records,
    }


def fetch_all_sp500_stocks(constituents: list[dict], start_date: datetime, end_date: datetime) -> dict:
    """
    Fetch historical data for all S&P 500 stocks.

    Args:
        constituents: List of constituent dictionaries with 'ticker', 'name', 'sector'
        start_date: Start date for historical data
        end_date: End date for historical data

    Returns:
        Dictionary mapping ticker to DataFrame with historical OHLCV data
    """
    stocks_data = {}
    total = len(constituents)
    skipped = []

    for idx, constituent in enumerate(constituents, 1):
        ticker = constituent["ticker"]
        print(f"Fetching {idx}/{total}: {ticker}...", file=sys.stderr)

        try:
            data = fetch_sp500_data(ticker, start_date, end_date)
            stocks_data[ticker] = data
        except Exception as e:
            # Try alternative ticker format for special characters (e.g., BRK.B -> BRK-B)
            if "." in ticker:
                alt_ticker = ticker.replace(".", "-")
                print(f"  Trying alternative ticker format: {alt_ticker}", file=sys.stderr)
                try:
                    data = fetch_sp500_data(alt_ticker, start_date, end_date)
                    stocks_data[ticker] = data  # Store under original ticker
                    continue
                except Exception:
                    pass  # Fall through to error handling below

            # Fail-fast: stop on first error
            print(f"Error: Failed to fetch data for {ticker}: {e}", file=sys.stderr)
            raise

    return stocks_data


def format_multi_stock_json_output(
    stocks_data: dict, constituents: list[dict], start_date: datetime, end_date: datetime
) -> dict:
    """
    Format multiple stocks' data as a JSON-serializable dictionary.

    Args:
        stocks_data: Dictionary mapping ticker to DataFrame with OHLCV data
        constituents: List of constituent dictionaries with metadata
        start_date: Start date of the data range
        end_date: End date of the data range

    Returns:
        Dictionary with metadata and stocks data
    """
    # Create a map of ticker to constituent for quick lookup
    constituent_map = {c["ticker"]: c for c in constituents}

    stocks = {}
    for ticker, data in stocks_data.items():
        constituent = constituent_map.get(ticker, {})

        # Reset index to make date a column
        data_reset = data.reset_index()

        # Convert to list of records
        records = []
        for idx, row in data_reset.iterrows():
            # Handle the date - it's usually the index
            if "Date" in row.index:
                date_value = row["Date"]
            elif hasattr(data, "index") and hasattr(data.index[idx], "strftime"):
                date_value = data.index[idx]
            else:
                date_value = data.index[idx]

            if hasattr(date_value, "strftime"):
                date_str = date_value.strftime("%Y-%m-%d")
            else:
                date_str = str(date_value)[:10]

            # Helper function to safely convert values
            def safe_float(val):
                try:
                    f_val = float(val)
                    return None if pd.isna(f_val) else round(f_val, 2)
                except (ValueError, TypeError):
                    return None

            def safe_int(val):
                try:
                    f_val = float(val)
                    return None if pd.isna(f_val) else int(f_val)
                except (ValueError, TypeError):
                    return None

            record = {
                "date": date_str,
                "open": safe_float(row["Open"]),
                "high": safe_float(row["High"]),
                "low": safe_float(row["Low"]),
                "close": safe_float(row["Close"]),
                "volume": safe_int(row["Volume"]),
            }
            records.append(record)

        stocks[ticker] = {
            "name": constituent.get("name", ticker),
            "sector": constituent.get("sector", ""),
            "data": records,
        }

    return {
        "metadata": {
            "type": "multi_stock",
            "start_date": start_date.strftime("%Y-%m-%d"),
            "end_date": end_date.strftime("%Y-%m-%d"),
            "total_stocks": len(stocks_data),
            "fetched_at": datetime.now().isoformat(),
        },
        "stocks": stocks,
    }


def main():
    parser = argparse.ArgumentParser(
        description="Fetch historical daily price and volume data for the S&P 500 and its constituent stocks.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Fetch S&P 500 index for last 1 year
  python fetch_sp500_data.py --period 1y

  # Fetch S&P 500 index for last 5 years
  python fetch_sp500_data.py --period 5y

  # Fetch specific ticker for specific date range
  python fetch_sp500_data.py --ticker AAPL --start-date 2020-01-01 --end-date 2023-12-31

  # Fetch data for a different ticker
  python fetch_sp500_data.py --ticker MSFT --period 2y

  # Fetch ALL S&P 500 constituent stocks for 1 year (saves to file)
  python fetch_sp500_data.py --all-sp500-stocks --period 1y --output sp500_all_1year.json

  # Refresh constituent list and fetch all stocks for 5 years
  python fetch_sp500_data.py --all-sp500-stocks --refresh-constituents --period 5y --output sp500_all_5year.json

  # Output single ticker to file
  python fetch_sp500_data.py --ticker AAPL --period 1y --output aapl_1year.json
        """,
    )

    parser.add_argument(
        "--ticker",
        type=str,
        default="^GSPC",
        help="Stock ticker symbol (default: ^GSPC for S&P 500)",
    )

    parser.add_argument(
        "--period",
        type=str,
        choices=["1y", "2y", "5y", "10y", "max"],
        help="Preset period for historical data (1y, 2y, 5y, 10y, or max)",
    )

    parser.add_argument(
        "--start-date",
        type=str,
        help="Start date in YYYY-MM-DD format (default: 1 year ago)",
    )

    parser.add_argument(
        "--end-date",
        type=str,
        help="End date in YYYY-MM-DD format (default: today)",
    )

    parser.add_argument(
        "--output",
        type=str,
        help="Output file path (default: print to stdout)",
    )

    parser.add_argument(
        "--all-sp500-stocks",
        action="store_true",
        help="Fetch data for all S&P 500 stocks instead of a single ticker (requires --output)",
    )

    parser.add_argument(
        "--refresh-constituents",
        action="store_true",
        help="Refresh the cached list of S&P 500 constituents from Wikipedia",
    )

    args = parser.parse_args()

    # Print help if no arguments are provided
    if len(sys.argv) == 1:
        parser.print_help()
        sys.exit(0)

    try:
        if args.all_sp500_stocks:
            # Multi-stock mode
            if not args.output:
                print("Error: --output is required when using --all-sp500-stocks", file=sys.stderr)
                sys.exit(1)

            if args.ticker != "^GSPC":
                print("Warning: --ticker is ignored when using --all-sp500-stocks", file=sys.stderr)

            # Determine date range
            start_date, end_date = get_date_range(args.period, args.start_date, args.end_date)

            # Load or fetch constituents
            constituents = load_constituents(refresh=args.refresh_constituents)
            print(f"Fetching data for {len(constituents)} stocks...", file=sys.stderr)

            # Fetch all stocks
            stocks_data = fetch_all_sp500_stocks(constituents, start_date, end_date)

            # Format output
            output = format_multi_stock_json_output(stocks_data, constituents, start_date, end_date)

            # Save to file
            with open(args.output, "w") as f:
                json.dump(output, f, indent=2)
            print(f"Data saved to {args.output}", file=sys.stderr)

        else:
            # Single ticker mode (original behavior)
            # Determine date range
            start_date, end_date = get_date_range(args.period, args.start_date, args.end_date)

            # Fetch data
            data = fetch_sp500_data(args.ticker, start_date, end_date)

            # Format output
            output = format_json_output(args.ticker, data, start_date, end_date)

            # Save or print
            if args.output:
                with open(args.output, "w") as f:
                    json.dump(output, f, indent=2)
                print(f"Data saved to {args.output}", file=sys.stderr)
            else:
                print(json.dumps(output, indent=2))

    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
