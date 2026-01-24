# Canvas Visualizer

A modern web application for creating beautiful data visualizations using the HTML5 Canvas API, built with React, TypeScript, and Vite.

## Features

- **TypeScript-first**: Full type safety for canvas operations and data structures
- **Material-UI Integration**: Professional UI controls with sliders, inputs, and switches
- **Interactive Controls Panel**: Real-time adjustment of visualization parameters
- **Reusable Canvas Component**: Type-safe React component for canvas rendering
- **Example Visualizations**:
  - Bar Charts with gradient fills and customizable bar count
  - Line Charts with data points and optional grid
  - Scatter Plots with variable point sizes
  - Animated Particle Systems with configurable speed and count
- **Color Schemes**: Multiple built-in color schemes (Blue, Rainbow, Warm, Cool, Monochrome)
- **Fast Development**: Vite provides instant HMR and optimized builds
- **Modern Stack**: React 18 + TypeScript + Vite + Material-UI (MUI)

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

Navigate to the project directory and install dependencies:

```bash
cd canvas-visualizer
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

The optimized build will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
canvas-visualizer/
├── src/
│   ├── components/
│   │   ├── Canvas.tsx           # Reusable Canvas component
│   │   └── ControlPanel.tsx     # MUI controls panel
│   ├── visualizations/
│   │   └── examples.ts          # Example drawing functions
│   ├── App.tsx                  # Main application
│   ├── App.css                  # Styling
│   ├── theme.ts                 # MUI theme configuration
│   └── main.tsx                 # Entry point
├── public/                      # Static assets
└── package.json
```

## UI Controls

The application includes a comprehensive controls panel built with Material-UI that allows real-time customization:

### Canvas Size Controls
- **Width & Height**: Adjust canvas dimensions (400-1200px width, 300-800px height)

### Visualization-Specific Controls

**Bar Chart**:
- Bar Count: Adjust the number of bars (3-20)
- Color Scheme: Choose from multiple color schemes
- Show Grid: Toggle background grid
- Show Labels: Toggle value labels

**Line Chart**:
- Line Smoothing: Control line smoothing (0-100%)
- Show Grid: Toggle background grid
- Show Labels: Toggle point labels

**Particle System**:
- Particle Count: Adjust number of particles (10-200)
- Animation Speed: Control animation speed (0.1x-3x)
- Enable Animation: Toggle animation on/off

### Global Controls
- **Color Scheme**: Blue, Rainbow, Warm, Cool, or Monochrome
- **Primary/Secondary Colors**: Custom color pickers for fine-grained control

## Usage

### Basic Canvas Component

The `Canvas` component accepts a draw function and dimensions:

```typescript
import { Canvas } from './components/Canvas';

function MyComponent() {
  const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    // Your drawing code here
    ctx.fillStyle = 'blue';
    ctx.fillRect(10, 10, 100, 100);
  };

  return <Canvas width={800} height={600} draw={draw} />;
}
```

### Using the Control Panel

The `ControlPanel` component provides interactive controls that update visualization parameters in real-time:

```typescript
import { ControlPanel, type VisualizationControls } from './components/ControlPanel';

function MyApp() {
  const [controls, setControls] = useState<VisualizationControls>({
    canvasWidth: 800,
    canvasHeight: 500,
    primaryColor: '#646cff',
    colorScheme: 'blue',
    showGrid: false,
    showLabels: true,
  });

  const handleControlChange = (key: keyof VisualizationControls, value: any) => {
    setControls(prev => ({ ...prev, [key]: value }));
  };

  return (
    <ControlPanel
      controls={controls}
      onControlChange={handleControlChange}
      visualizationType="bar"
    />
  );
}
```

### Creating Custom Visualizations

Add your own visualization functions to `src/visualizations/` with support for configuration:

```typescript
import { VisualizationConfig } from './visualizations/examples';

export const drawMyVisualization = (
  ctx: CanvasRenderingContext2D,
  data: YourDataType[],
  width: number,
  height: number,
  config: VisualizationConfig = {}
) => {
  // Access user-controlled settings
  const primaryColor = config.primaryColor || '#646cff';
  const showGrid = config.showGrid || false;

  // Your canvas drawing code
  data.forEach(item => {
    ctx.fillStyle = primaryColor;
    ctx.fillRect(item.x, item.y, item.width, item.height);
  });
};
```

### Working with Data

The example visualizations show different patterns for data-driven rendering:

- **Bar Chart**: Simple array of numbers
- **Line Chart**: Time series data
- **Scatter Plot**: Array of `DataPoint` objects with x, y, and value properties
- **Particles**: Animated, time-based rendering

You can extend the `DataPoint` interface or create your own data types:

```typescript
export interface CustomDataPoint {
  x: number;
  y: number;
  label: string;
  color: string;
  // Add your custom properties
}
```

## Canvas API Tips

### Performance

- Use `requestAnimationFrame` for animations
- Clear only the necessary portions of the canvas when possible
- Cache complex calculations outside the draw loop
- Use `ctx.save()` and `ctx.restore()` to manage canvas state

### Common Operations

```typescript
// Drawing shapes
ctx.fillRect(x, y, width, height);        // Rectangle
ctx.arc(x, y, radius, 0, Math.PI * 2);    // Circle
ctx.moveTo(x, y); ctx.lineTo(x2, y2);     // Lines

// Styling
ctx.fillStyle = 'color';                   // Fill color
ctx.strokeStyle = 'color';                 // Stroke color
ctx.lineWidth = 2;                         // Line width
ctx.font = '16px sans-serif';              // Text font

// Gradients
const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
gradient.addColorStop(0, 'color1');
gradient.addColorStop(1, 'color2');
ctx.fillStyle = gradient;

// Transformations
ctx.translate(x, y);                       // Move origin
ctx.rotate(angle);                         // Rotate
ctx.scale(x, y);                           // Scale
```

## Customizing Material-UI

### Theme Customization

The app uses a custom MUI theme defined in `src/theme.ts`. You can customize colors, typography, and component styles:

```typescript
import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#646cff',  // Change primary color
    },
    secondary: {
      main: '#61dafb',  // Change secondary color
    },
  },
  typography: {
    fontFamily: 'Your-Font, sans-serif',
  },
});
```

### Adding Custom Controls

Extend the `VisualizationControls` interface to add new control parameters:

```typescript
// In ControlPanel.tsx
export interface VisualizationControls {
  // Add your custom controls
  myCustomSetting?: number;
  anotherOption?: boolean;
  // ... existing controls
}
```

Then add the corresponding UI components in the `ControlPanel` component:

```typescript
<Box sx={{ mb: 3 }}>
  <Typography variant="subtitle2" gutterBottom>
    My Custom Setting: {controls.myCustomSetting || 50}
  </Typography>
  <Slider
    value={controls.myCustomSetting || 50}
    onChange={handleSliderChange('myCustomSetting')}
    min={0}
    max={100}
  />
</Box>
```

### Available MUI Components

The project includes these MUI components:
- **Slider**: For numeric range inputs
- **TextField**: For text and number inputs, including color pickers
- **Select/MenuItem**: For dropdown selections
- **Switch**: For boolean toggles
- **ButtonGroup/Button**: For mode selection
- **Typography**: For labels and text
- **Box/Paper/Container**: For layout

## Next Steps

1. **Add Your Data**: Replace the sample data with your own datasets
2. **Create Custom Visualizations**: Build visualization functions for your specific needs
3. **Add Interactivity**: Use mouse/touch events to make visualizations interactive
4. **Optimize Performance**: Profile and optimize for large datasets
5. **Export Images**: Add functionality to export canvas as PNG/JPG

## Resources

- [MDN Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev/guide/)
- [Material-UI Documentation](https://mui.com/material-ui/getting-started/)
- [MUI Components](https://mui.com/material-ui/all-components/)
- [MUI Theming](https://mui.com/material-ui/customization/theming/)

## License

MIT
