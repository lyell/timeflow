import { useState, useCallback, useEffect, useMemo } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, Box, Container, Typography, ButtonGroup, Button } from '@mui/material';
import { Canvas } from './components/Canvas';
import { ControlPanel, type VisualizationControls } from './components/ControlPanel';
import {
  drawBarChart,
  drawLineChart,
  drawParticles,
  drawScatterPlot,
  type DataPoint,
} from './visualizations/examples';
import { theme } from './theme';

type VisualizationType = 'bar' | 'line' | 'particles' | 'scatter';

function App() {
  const [visualizationType, setVisualizationType] = useState<VisualizationType>('bar');
  const [time, setTime] = useState(0);
  const [controls, setControls] = useState<VisualizationControls>({
    barCount: 8,
    lineSmoothing: 0,
    particleCount: 50,
    animationSpeed: 1,
    canvasWidth: 800,
    canvasHeight: 500,
    primaryColor: '#646cff',
    secondaryColor: '#4a5ab8',
    showGrid: false,
    showLabels: true,
    enableAnimation: true,
    colorScheme: 'blue',
  });

  // Generate data based on controls
  const barData = useMemo(
    () => Array.from({ length: controls.barCount || 8 }, () => Math.floor(Math.random() * 100) + 20),
    [controls.barCount]
  );

  const lineData = useMemo(
    () => Array.from({ length: 12 }, () => Math.floor(Math.random() * 80) + 20),
    []
  );

  const scatterData: DataPoint[] = useMemo(
    () => Array.from({ length: 50 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      value: Math.random() * 50 + 10,
    })),
    []
  );

  // Animation loop for particles
  useEffect(() => {
    if (visualizationType !== 'particles' || !controls.enableAnimation) return;

    const interval = setInterval(() => {
      setTime(t => t + 16 * (controls.animationSpeed || 1));
    }, 16);

    return () => clearInterval(interval);
  }, [visualizationType, controls.enableAnimation, controls.animationSpeed]);

  const handleControlChange = useCallback((key: keyof VisualizationControls, value: any) => {
    setControls(prev => ({ ...prev, [key]: value }));
  }, []);

  // Draw functions for each visualization type
  const drawBar = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    drawBarChart(ctx, barData, canvas.width, canvas.height, {
      primaryColor: controls.primaryColor,
      secondaryColor: controls.secondaryColor,
      showGrid: controls.showGrid,
      showLabels: controls.showLabels,
      colorScheme: controls.colorScheme,
    });
  }, [barData, controls]);

  const drawLine = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    drawLineChart(ctx, lineData, canvas.width, canvas.height, {
      primaryColor: controls.primaryColor,
      showGrid: controls.showGrid,
      showLabels: controls.showLabels,
      colorScheme: controls.colorScheme,
    });
  }, [lineData, controls]);

  const drawParticlesAnimated = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    // Clear with slight trail effect
    ctx.fillStyle = 'rgba(10, 10, 20, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawParticles(
      ctx,
      canvas.width,
      canvas.height,
      time,
      controls.particleCount,
      controls.colorScheme || 'rainbow'
    );
  }, [time, controls.particleCount, controls.colorScheme]);

  const drawScatter = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    drawScatterPlot(ctx, scatterData, canvas.width, canvas.height, {
      showGrid: controls.showGrid,
      showLabels: controls.showLabels,
    });
  }, [scatterData, controls]);

  const getDrawFunction = () => {
    switch (visualizationType) {
      case 'bar':
        return drawBar;
      case 'line':
        return drawLine;
      case 'particles':
        return drawParticlesAnimated;
      case 'scatter':
        return drawScatter;
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="h2"
            component="h1"
            gutterBottom
            sx={{
              background: 'linear-gradient(135deg, #646cff 0%, #747bff 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontWeight: 700,
            }}
          >
            Canvas Visualizer
          </Typography>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Interactive data visualizations using the Canvas API
          </Typography>

          <ButtonGroup variant="outlined" sx={{ mt: 3 }}>
            <Button
              onClick={() => setVisualizationType('bar')}
              variant={visualizationType === 'bar' ? 'contained' : 'outlined'}
            >
              Bar Chart
            </Button>
            <Button
              onClick={() => setVisualizationType('line')}
              variant={visualizationType === 'line' ? 'contained' : 'outlined'}
            >
              Line Chart
            </Button>
            <Button
              onClick={() => setVisualizationType('scatter')}
              variant={visualizationType === 'scatter' ? 'contained' : 'outlined'}
            >
              Scatter Plot
            </Button>
            <Button
              onClick={() => setVisualizationType('particles')}
              variant={visualizationType === 'particles' ? 'contained' : 'outlined'}
            >
              Particles
            </Button>
          </ButtonGroup>
        </Box>

        <Box
          sx={{
            display: 'flex',
            gap: 3,
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: 'flex-start',
          }}
        >
          <ControlPanel
            controls={controls}
            onControlChange={handleControlChange}
            visualizationType={visualizationType}
          />

          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            <Canvas
              width={controls.canvasWidth || 800}
              height={controls.canvasHeight || 500}
              draw={getDrawFunction()}
              className="main-canvas"
            />
          </Box>
        </Box>

        <Box sx={{ mt: 4, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom color="primary">
            About this visualization
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {visualizationType === 'bar' && (
              'Bar chart with customizable colors and grid. Adjust the bar count and color scheme using the controls.'
            )}
            {visualizationType === 'line' && (
              'Line chart with data points and optional grid lines. Perfect for showing trends over time.'
            )}
            {visualizationType === 'scatter' && (
              'Scatter plot showing data point relationships. Point size represents value magnitude.'
            )}
            {visualizationType === 'particles' && (
              'Animated particle system. Adjust particle count, speed, and colors to create unique animations.'
            )}
          </Typography>
        </Box>
      </Container>
    </ThemeProvider>
  );
}

export default App;
