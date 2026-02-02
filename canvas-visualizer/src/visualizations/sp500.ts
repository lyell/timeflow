import type { SP500Data, ColorTheme, CalculationType } from '../types/sp500';
import { getColorForPercent } from '../utils/colorMaps';

const GRID_COLS = 23;
const GRID_ROWS = 22;

export function drawSP500Grid(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  data: SP500Data,
  dateIndex: number,
  colorTheme: ColorTheme,
  calculationType: CalculationType,
  smoothing: boolean = false
): void {
  const cellWidth = canvas.width / GRID_COLS;
  const cellHeight = canvas.height / GRID_ROWS;

  // Draw background
  ctx.fillStyle = '#0a0a14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Get sorted stocks - sort by final smoothed value if smoothing is on
  let stocksToRender = data.stocks;
  if (smoothing) {
    stocksToRender = [...data.stocks].sort((a, b) => {
      const finalChangeA = a.cumulativePercentChangesSmoothed[a.cumulativePercentChangesSmoothed.length - 1];
      const finalChangeB = b.cumulativePercentChangesSmoothed[b.cumulativePercentChangesSmoothed.length - 1];
      return finalChangeB - finalChangeA; // Best to worst
    });
  }

  // Draw each stock cell
  stocksToRender.forEach((stock, index) => {
    // Get the appropriate % change based on calculation type and smoothing
    let percentChanges;
    if (smoothing) {
      percentChanges =
        calculationType === 'daily'
          ? stock.dailyPercentChangesSmoothed
          : stock.cumulativePercentChangesSmoothed;
    } else {
      percentChanges =
        calculationType === 'daily'
          ? stock.dailyPercentChanges
          : stock.cumulativePercentChanges;
    }

    const percentChange = percentChanges[dateIndex] || 0;
    const color = getColorForPercent(percentChange, colorTheme);

    // Calculate grid position
    const col = index % GRID_COLS;
    const row = Math.floor(index / GRID_COLS);
    const x = col * cellWidth;
    const y = row * cellHeight;

    // Draw filled rectangle
    ctx.fillStyle = color;
    ctx.fillRect(x, y, cellWidth, cellHeight);

    // Draw subtle cell border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x, y, cellWidth, cellHeight);
  });
}

// Export grid dimensions for layout calculations
export function getGridDimensions() {
  return {
    cols: GRID_COLS,
    rows: GRID_ROWS,
    totalCells: GRID_COLS * GRID_ROWS,
  };
}
