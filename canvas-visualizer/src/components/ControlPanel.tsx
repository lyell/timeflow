import {
  Box,
  Paper,
  Typography,
  Slider,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Divider,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';

export type ColorScheme = 'blue' | 'rainbow' | 'warm' | 'cool' | 'monochrome';

export interface VisualizationControls {
  // Numeric controls
  barCount?: number;
  lineSmoothing?: number;
  particleCount?: number;
  animationSpeed?: number;
  canvasWidth?: number;
  canvasHeight?: number;

  // Color controls
  primaryColor?: string;
  secondaryColor?: string;

  // Boolean toggles
  showGrid?: boolean;
  showLabels?: boolean;
  enableAnimation?: boolean;

  // Selection
  colorScheme?: ColorScheme;
}

interface ControlPanelProps {
  controls: VisualizationControls;
  onControlChange: (key: keyof VisualizationControls, value: any) => void;
  visualizationType: string;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  controls,
  onControlChange,
  visualizationType,
}) => {
  const handleSliderChange = (key: keyof VisualizationControls) => (
    _event: Event,
    value: number | number[]
  ) => {
    onControlChange(key, value as number);
  };

  const handleInputChange = (key: keyof VisualizationControls) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.type === 'number'
      ? Number(event.target.value)
      : event.target.value;
    onControlChange(key, value);
  };

  const handleSelectChange = (key: keyof VisualizationControls) => (
    event: SelectChangeEvent
  ) => {
    onControlChange(key, event.target.value);
  };

  const handleSwitchChange = (key: keyof VisualizationControls) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    onControlChange(key, event.target.checked);
  };

  return (
    <Paper
      elevation={3}
      sx={{
        p: 3,
        maxWidth: 400,
        width: '100%',
      }}
    >
      <Typography variant="h6" gutterBottom>
        Visualization Controls
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Adjust parameters to customize your visualization
      </Typography>

      <Divider sx={{ my: 2 }} />

      {/* Canvas Size Controls */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Canvas Size
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label="Width"
            type="number"
            size="small"
            value={controls.canvasWidth || 800}
            onChange={handleInputChange('canvasWidth')}
            inputProps={{ min: 400, max: 1200, step: 50 }}
            sx={{ flex: 1 }}
          />
          <TextField
            label="Height"
            type="number"
            size="small"
            value={controls.canvasHeight || 500}
            onChange={handleInputChange('canvasHeight')}
            inputProps={{ min: 300, max: 800, step: 50 }}
            sx={{ flex: 1 }}
          />
        </Box>
      </Box>

      {/* Bar Chart Specific Controls */}
      {visualizationType === 'bar' && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            Bar Count: {controls.barCount || 8}
          </Typography>
          <Slider
            value={controls.barCount || 8}
            onChange={handleSliderChange('barCount')}
            min={3}
            max={20}
            step={1}
            marks
            valueLabelDisplay="auto"
          />
        </Box>
      )}


      {/* Particle System Controls */}
      {visualizationType === 'particles' && (
        <>
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom>
              Particle Count: {controls.particleCount || 50}
            </Typography>
            <Slider
              value={controls.particleCount || 50}
              onChange={handleSliderChange('particleCount')}
              min={10}
              max={200}
              step={10}
              valueLabelDisplay="auto"
            />
          </Box>
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom>
              Animation Speed: {controls.animationSpeed || 1}x
            </Typography>
            <Slider
              value={controls.animationSpeed || 1}
              onChange={handleSliderChange('animationSpeed')}
              min={0.1}
              max={3}
              step={0.1}
              valueLabelDisplay="auto"
              valueLabelFormat={(value) => `${value}x`}
            />
          </Box>
        </>
      )}

      {/* Color Controls */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Color Scheme
        </Typography>
        <FormControl fullWidth size="small">
          <InputLabel>Scheme</InputLabel>
          <Select
            value={controls.colorScheme || 'blue'}
            label="Scheme"
            onChange={handleSelectChange('colorScheme')}
          >
            <MenuItem value="blue">Blue</MenuItem>
            <MenuItem value="rainbow">Rainbow</MenuItem>
            <MenuItem value="warm">Warm</MenuItem>
            <MenuItem value="cool">Cool</MenuItem>
            <MenuItem value="monochrome">Monochrome</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Custom Colors
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label="Primary"
            type="color"
            size="small"
            value={controls.primaryColor || '#646cff'}
            onChange={handleInputChange('primaryColor')}
            sx={{ flex: 1 }}
          />
          <TextField
            label="Secondary"
            type="color"
            size="small"
            value={controls.secondaryColor || '#4a5ab8'}
            onChange={handleInputChange('secondaryColor')}
            sx={{ flex: 1 }}
          />
        </Box>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Toggle Controls */}
      <Box>
        <Typography variant="subtitle2" gutterBottom>
          Display Options
        </Typography>
        {visualizationType === 'bar' && (
          <>
            <FormControlLabel
              control={
                <Switch
                  checked={controls.showGrid || false}
                  onChange={handleSwitchChange('showGrid')}
                />
              }
              label="Show Grid"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={controls.showLabels !== false}
                  onChange={handleSwitchChange('showLabels')}
                />
              }
              label="Show Labels"
            />
          </>
        )}
        {(visualizationType === 'line' || visualizationType === 'scatter') && (
          <FormControlLabel
            control={
              <Switch
                checked={controls.showGrid || false}
                onChange={handleSwitchChange('showGrid')}
              />
            }
            label="Show Grid"
          />
        )}
        {visualizationType === 'particles' && (
          <FormControlLabel
            control={
              <Switch
                checked={controls.enableAnimation !== false}
                onChange={handleSwitchChange('enableAnimation')}
              />
            }
            label="Enable Animation"
          />
        )}
      </Box>
    </Paper>
  );
};
