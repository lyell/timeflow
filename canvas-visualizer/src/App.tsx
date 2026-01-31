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

  // References for animation loop
  const frameCountRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const resizeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
        setCurrentDateIndex((prev) => (prev + 1) % data.dates.length);
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, animationSpeed, data]);

  // Get current date
  const currentDate = useMemo(() => {
    if (!data || currentDateIndex >= data.dates.length) return '';
    return data.dates[currentDateIndex];
  }, [data, currentDateIndex]);

  // Draw function
  const drawFunction = useCallback(
    (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      if (!data) return;
      drawSP500Grid(ctx, canvas, data, currentDateIndex, colorTheme, calculationType);
    },
    [data, currentDateIndex, colorTheme, calculationType]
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

        {/* Control Panel */}
        <ControlPanel
          controls={{
            colorTheme,
            animationSpeed,
            isPlaying,
            calculationType,
            currentDate,
          }}
          onControlChange={handleControlChange}
        />
      </Box>
    </ThemeProvider>
  );
}

export default App;
