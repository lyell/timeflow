/**
 * Example visualization functions demonstrating different canvas techniques
 */

export interface DataPoint {
  x: number;
  y: number;
  value?: number;
  label?: string;
}

export type ColorScheme = 'blue' | 'rainbow' | 'warm' | 'cool' | 'monochrome';

export interface VisualizationConfig {
  primaryColor?: string;
  secondaryColor?: string;
  showGrid?: boolean;
  showLabels?: boolean;
  colorScheme?: ColorScheme;
  lineSmoothing?: number;
}

const getColorForScheme = (
  scheme: ColorScheme | undefined,
  index: number,
  total: number,
  defaultColor: string,
  alpha: number = 1
): string => {
  switch (scheme) {
    case 'rainbow':
      return `hsla(${(index / total) * 360}, 70%, 60%, ${alpha})`;
    case 'warm':
      return `hsla(${30 + (index / total) * 60}, 80%, 60%, ${alpha})`;
    case 'cool':
      return `hsla(${180 + (index / total) * 120}, 70%, 60%, ${alpha})`;
    case 'monochrome':
      return `hsla(0, 0%, ${30 + (index / total) * 40}%, ${alpha})`;
    default:
      return defaultColor;
  }
};

/**
 * Draw a bar chart from data
 */
export const drawBarChart = (
  ctx: CanvasRenderingContext2D,
  data: number[],
  width: number,
  height: number,
  config: VisualizationConfig = {}
) => {
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const barWidth = chartWidth / data.length;
  const maxValue = Math.max(...data);

  const primaryColor = config.primaryColor || '#646cff';
  const secondaryColor = config.secondaryColor || '#4a5ab8';

  // Draw axes
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, height - padding);
  ctx.lineTo(width - padding, height - padding);
  ctx.stroke();

  // Draw grid if enabled
  if (config.showGrid) {
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padding + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }
  }

  // Draw bars
  data.forEach((value, index) => {
    const barHeight = (value / maxValue) * chartHeight;
    const x = padding + index * barWidth;
    const y = height - padding - barHeight;

    // Gradient fill
    const gradient = ctx.createLinearGradient(x, y, x, height - padding);

    if (config.colorScheme && config.colorScheme !== 'blue') {
      const colorTop = getColorForScheme(config.colorScheme, index, data.length, primaryColor, 1);
      const colorBottom = getColorForScheme(config.colorScheme, index, data.length, primaryColor, 0.6);
      gradient.addColorStop(0, colorTop);
      gradient.addColorStop(1, colorBottom);
    } else {
      gradient.addColorStop(0, primaryColor);
      gradient.addColorStop(1, secondaryColor);
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(x + 5, y, barWidth - 10, barHeight);

    // Value label
    if (config.showLabels !== false) {
      ctx.fillStyle = '#fff';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(value.toString(), x + barWidth / 2, y - 5);
    }
  });
};

/**
 * Draw a line chart from data points
 */
export const drawLineChart = (
  ctx: CanvasRenderingContext2D,
  data: number[],
  width: number,
  height: number,
  config: VisualizationConfig = {}
) => {
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const maxValue = Math.max(...data);
  const minValue = Math.min(...data);
  const range = maxValue - minValue;

  const primaryColor = config.primaryColor || '#646cff';

  // Draw background grid
  if (config.showGrid !== false) {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padding + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }
  }

  // Draw line (with color scheme support)
  ctx.lineWidth = 3;

  if (config.colorScheme && config.colorScheme !== 'blue') {
    // Draw each segment with a different color
    data.forEach((value, index) => {
      const x = padding + (index / (data.length - 1)) * chartWidth;
      const y = height - padding - ((value - minValue) / range) * chartHeight;

      if (index > 0) {
        const prevValue = data[index - 1];
        const prevX = padding + ((index - 1) / (data.length - 1)) * chartWidth;
        const prevY = height - padding - ((prevValue - minValue) / range) * chartHeight;

        const color = getColorForScheme(config.colorScheme, index - 1, data.length, primaryColor, 1);
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    });
  } else {
    // Draw as a single line with primary color
    ctx.strokeStyle = primaryColor;
    ctx.beginPath();

    data.forEach((value, index) => {
      const x = padding + (index / (data.length - 1)) * chartWidth;
      const y = height - padding - ((value - minValue) / range) * chartHeight;

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();
  }

  // Draw points
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 2;
  data.forEach((value, index) => {
    const x = padding + (index / (data.length - 1)) * chartWidth;
    const y = height - padding - ((value - minValue) / range) * chartHeight;

    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Value labels
    if (config.showLabels) {
      ctx.fillStyle = '#fff';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(value.toString(), x, y - 10);
    }
  });
};

/**
 * Draw animated particles
 */
export const drawParticles = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  particleCount: number = 50,
  colorScheme: ColorScheme = 'rainbow'
) => {
  for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2 + time * 0.001;
    const radius = 100 + Math.sin(time * 0.002 + i) * 50;
    const x = width / 2 + Math.cos(angle) * radius;
    const y = height / 2 + Math.sin(angle) * radius;
    const size = 3 + Math.sin(time * 0.003 + i) * 2;

    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);

    let colorCenter: string;
    let colorEdge: string;
    if (colorScheme === 'rainbow') {
      colorCenter = `hsla(${(i * 360) / particleCount}, 70%, 60%, 1)`;
      colorEdge = `hsla(${(i * 360) / particleCount}, 70%, 60%, 0)`;
    } else {
      colorCenter = getColorForScheme(colorScheme, i, particleCount, '#646cff', 1);
      colorEdge = getColorForScheme(colorScheme, i, particleCount, '#646cff', 0);
    }

    gradient.addColorStop(0, colorCenter);
    gradient.addColorStop(1, colorEdge);

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
};

/**
 * Draw a scatter plot
 */
export const drawScatterPlot = (
  ctx: CanvasRenderingContext2D,
  data: DataPoint[],
  width: number,
  height: number,
  config: VisualizationConfig = {}
) => {
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxX = Math.max(...data.map(d => d.x));
  const maxY = Math.max(...data.map(d => d.y));

  // Draw grid if enabled
  if (config.showGrid) {
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    // Vertical grid lines
    for (let i = 0; i <= 5; i++) {
      const x = padding + (chartWidth / 5) * i;
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, height - padding);
      ctx.stroke();
    }
    // Horizontal grid lines
    for (let i = 0; i <= 5; i++) {
      const y = padding + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }
  }

  // Draw axes
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, height - padding);
  ctx.lineTo(width - padding, height - padding);
  ctx.stroke();

  // Draw points
  data.forEach(point => {
    const x = padding + (point.x / maxX) * chartWidth;
    const y = height - padding - (point.y / maxY) * chartHeight;
    const size = point.value ? point.value / 10 : 5;

    ctx.fillStyle = `hsla(${(point.x / maxX) * 240}, 70%, 60%, 0.7)`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    // Value labels
    if (config.showLabels && point.label) {
      ctx.fillStyle = '#fff';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(point.label, x, y - size - 5);
    }
  });
};
