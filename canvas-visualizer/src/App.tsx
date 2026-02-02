import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, Box, CircularProgress } from '@mui/material';
import { Canvas } from './components/Canvas';
import { ControlPanel, type SP500Controls } from './components/ControlPanel';
import { drawSP500Grid } from './visualizations/sp500';
import { loadSP500Data } from './utils/dataLoader';
import type { SP500Data, ColorTheme, CalculationType } from './types/sp500';
import { theme } from './theme';

function App() {
  const GRID_COLS = 23;
  const GRID_ROWS = 22;
  const [data, setData] = useState<SP500Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Canvas dimensions
  const [canvasDimensions, setCanvasDimensions] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  // Animation state
  const [currentDateIndex, setCurrentDateIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [colorTheme, setColorTheme] = useState<ColorTheme>('red-green');
  const [calculationType, setCalculationType] = useState<CalculationType>('cumulative');
  const [autoLoop, setAutoLoop] = useState(true);
  const [autoReverse, setAutoReverse] = useState(false);
  const [animationDirection, setAnimationDirection] = useState<'forward' | 'backward'>('forward');
  const [smoothing, setSmoothing] = useState(true);
  const [controlPanelCollapsed, setControlPanelCollapsed] = useState(false);

  // Hover state
  const [tooltipContent, setTooltipContent] = useState<string>('');
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Calculate tooltip position with edge detection
  const calculateTooltipPos = useCallback((mouseX: number, mouseY: number, _content: string) => {
    const TOOLTIP_WIDTH = 160;
    const TOOLTIP_HEIGHT = 70;
    const OFFSET = 10;
    const EDGE_MARGIN = 10;

    let left = mouseX + OFFSET;
    let top = mouseY + OFFSET;

    // Check right edge
    if (left + TOOLTIP_WIDTH + EDGE_MARGIN > window.innerWidth) {
      left = mouseX - TOOLTIP_WIDTH - OFFSET;
    }

    // Check bottom edge
    if (top + TOOLTIP_HEIGHT + EDGE_MARGIN > window.innerHeight) {
      top = mouseY - TOOLTIP_HEIGHT - OFFSET;
    }

    // Ensure we don't go off the left edge
    if (left < EDGE_MARGIN) {
      left = EDGE_MARGIN;
    }

    // Ensure we don't go off the top edge
    if (top < EDGE_MARGIN) {
      top = EDGE_MARGIN;
    }

    return { x: left, y: top };
  }, []);

  // References for animation loop
  const frameCountRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const resizeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHoveredPosRef = useRef<{ col: number; row: number } | null>(null);
  const lastMousePosRef = useRef<{ x: number; y: number } | null>(null);
  const isWaitingForRestartRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load data on mount
  useEffect(() => {
    (async () => {
      try {
        const loadedData = await loadSP500Data();
        setData(loadedData);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
        setLoading(false);
      }
    })();
  }, []);

  // Handle window resize with debouncing
  useEffect(() => {
    const handleResize = () => {
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }
      resizeTimeoutRef.current = setTimeout(() => {
        setCanvasDimensions({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      }, 150);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }
    };
  }, []);

  // Restart handler
  const handleRestart = useCallback(() => {
    setCurrentDateIndex(0);
    setIsPlaying(true);
    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }
  }, []);

  // Check if we've reached the end and need to pause
  useEffect(() => {
    if (!data) return;

    const isAtEnd = currentDateIndex === data.dates.length - 1;
    const isAtStart = currentDateIndex === 0;

    if (isAtEnd && isPlaying && autoLoop && !isWaitingForRestartRef.current) {
      // Pause animation for 5 seconds before looping
      isWaitingForRestartRef.current = true;
      setIsPlaying(false);

      pauseTimeoutRef.current = setTimeout(() => {
        if (autoReverse) {
          // Reverse direction instead of jumping to start
          setAnimationDirection('backward');
        } else {
          // Jump back to start
          setCurrentDateIndex(0);
        }
        setIsPlaying(true);
        isWaitingForRestartRef.current = false;
      }, 5000);
    } else if (isAtStart && isPlaying && animationDirection === 'backward' && autoLoop && !isWaitingForRestartRef.current) {
      // Reached the start while going backward, reverse to forward
      isWaitingForRestartRef.current = true;
      setIsPlaying(false);

      pauseTimeoutRef.current = setTimeout(() => {
        setAnimationDirection('forward');
        setIsPlaying(true);
        isWaitingForRestartRef.current = false;
      }, 5000);
    } else if (!autoLoop && isWaitingForRestartRef.current && pauseTimeoutRef.current) {
      // If auto-loop was toggled off while waiting to restart, cancel the timeout
      clearTimeout(pauseTimeoutRef.current);
      isWaitingForRestartRef.current = false;
    }
  }, [currentDateIndex, data, isPlaying, autoLoop, autoReverse, animationDirection]);

  // Animation loop using requestAnimationFrame
  useEffect(() => {
    if (!isPlaying || !data) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const animate = () => {
      frameCountRef.current++;

      // Frame-skipping for speed control
      // At 1x speed: ~1 date per second (60fps / 60 = 1 frame skip)
      // At 2x speed: ~2 dates per second (60 / 30 = 2 frame skip)
      const framesPerUpdate = Math.max(1, Math.floor(60 / (animationSpeed * 10)));

      if (frameCountRef.current >= framesPerUpdate) {
        frameCountRef.current = 0;
        setCurrentDateIndex((prev) => {
          if (animationDirection === 'backward') {
            const next = prev - 1;
            // Clamp to 0, don't go below
            if (next < 0) {
              return prev;
            }
            return next;
          } else {
            const next = prev + 1;
            // Clamp to last valid index, don't go beyond
            if (next >= data.dates.length) {
              return prev;
            }
            return next;
          }
        });
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, animationSpeed, data, animationDirection]);

  // Get current date
  const currentDate = useMemo(() => {
    if (!data || currentDateIndex >= data.dates.length) return '';
    return data.dates[currentDateIndex];
  }, [data, currentDateIndex]);

  // Update tooltip when date changes (for stationary mouse)
  useEffect(() => {
    if (!data || !lastHoveredPosRef.current || !tooltipContent || !lastMousePosRef.current) {
      return;
    }

    const { col, row } = lastHoveredPosRef.current;
    const stockIndex = row * GRID_COLS + col;

    if (stockIndex < 0 || stockIndex >= data.stocks.length) {
      return;
    }

    const stock = data.stocks[stockIndex];
    const percentChanges =
      calculationType === 'daily'
        ? stock.dailyPercentChanges
        : stock.cumulativePercentChanges;
    const percentChange = percentChanges[currentDateIndex] || 0;

    const content = `${stock.ticker}\n${stock.name}\n${percentChange.toFixed(2)}%`;
    setTooltipContent(content);
    // Recalculate position in case we're near an edge
    setTooltipPos(calculateTooltipPos(lastMousePosRef.current.x, lastMousePosRef.current.y, content));
  }, [data, currentDateIndex, calculationType, calculateTooltipPos]);

  // Handle canvas mouse move for hover tooltips
  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!data || !canvasRef.current) {
        setTooltipContent('');
        lastHoveredPosRef.current = null;
        return;
      }

      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Calculate which cell is hovered
      const cellWidth = canvasDimensions.width / GRID_COLS;
      const cellHeight = canvasDimensions.height / GRID_ROWS;

      const col = Math.floor(x / cellWidth);
      const row = Math.floor(y / cellHeight);

      // Clamp to grid bounds
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) {
        setTooltipContent('');
        lastHoveredPosRef.current = null;
        return;
      }

      const stockIndex = row * GRID_COLS + col;

      if (stockIndex < 0 || stockIndex >= data.stocks.length) {
        setTooltipContent('');
        lastHoveredPosRef.current = null;
        return;
      }

      // Store hovered position for tooltip updates
      lastHoveredPosRef.current = { col, row };
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };

      const stock = data.stocks[stockIndex];
      const percentChanges =
        calculationType === 'daily'
          ? stock.dailyPercentChanges
          : stock.cumulativePercentChanges;
      const percentChange = percentChanges[currentDateIndex] || 0;

      const content = `${stock.ticker}\n${stock.name}\n${percentChange.toFixed(2)}%`;
      setTooltipContent(content);
      setTooltipPos(calculateTooltipPos(e.clientX, e.clientY, content));
    },
    [data, currentDateIndex, calculationType, canvasDimensions, calculateTooltipPos]
  );

  const handleCanvasMouseLeave = useCallback(() => {
    setTooltipContent('');
    lastHoveredPosRef.current = null;
    lastMousePosRef.current = null;
  }, []);

  // Draw function
  const drawFunction = useCallback(
    (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      if (!data) return;
      canvasRef.current = canvas;
      drawSP500Grid(ctx, canvas, data, currentDateIndex, colorTheme, calculationType, smoothing);
    },
    [data, currentDateIndex, colorTheme, calculationType, smoothing]
  );

  // Handle control changes
  const handleControlChange = useCallback((key: keyof SP500Controls, value: any) => {
    switch (key) {
      case 'colorTheme':
        setColorTheme(value);
        break;
      case 'animationSpeed':
        setAnimationSpeed(value);
        break;
      case 'isPlaying':
        setIsPlaying(value);
        break;
      case 'calculationType':
        setCalculationType(value);
        break;
      case 'autoLoop':
        setAutoLoop(value);
        break;
      case 'autoReverse':
        setAutoReverse(value);
        break;
      case 'smoothing':
        setSmoothing(value);
        break;
    }
  }, []);

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          sx={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#0a0a14',
          }}
        >
          <CircularProgress />
        </Box>
      </ThemeProvider>
    );
  }

  if (error) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          sx={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#0a0a14',
            color: '#fff',
            fontSize: '18px',
          }}
        >
          Error: {error}
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          backgroundColor: '#0a0a14',
          position: 'relative',
        }}
      >
        <Canvas
          width={canvasDimensions.width}
          height={canvasDimensions.height}
          draw={drawFunction}
          className="sp500-canvas"
          onMouseMove={handleCanvasMouseMove}
          onMouseLeave={handleCanvasMouseLeave}
        />

        {/* Date overlay */}
        <Box
          sx={{
            position: 'absolute',
            top: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            color: '#fff',
            fontSize: '32px',
            fontWeight: 300,
            textShadow: '0 2px 8px rgba(0,0,0,0.5)',
            pointerEvents: 'none',
          }}
        >
          {currentDate}
        </Box>

        {/* Hover tooltip */}
        {tooltipContent && (
          <Box
            sx={{
              position: 'fixed',
              left: `${tooltipPos.x}px`,
              top: `${tooltipPos.y}px`,
              backgroundColor: 'rgba(0, 0, 0, 0.9)',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: '4px',
              fontSize: '12px',
              whiteSpace: 'pre-line',
              pointerEvents: 'none',
              zIndex: 1000,
              fontFamily: 'monospace',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          >
            {tooltipContent}
          </Box>
        )}

        {/* Control Panel */}
        <ControlPanel
          controls={{
            colorTheme,
            animationSpeed,
            isPlaying,
            calculationType,
            currentDate,
            autoLoop,
            autoReverse,
            smoothing,
            onRestart: handleRestart,
          }}
          onControlChange={handleControlChange}
          collapsed={controlPanelCollapsed}
          onCollapsedChange={setControlPanelCollapsed}
        />
      </Box>
    </ThemeProvider>
  );
}

export default App;
