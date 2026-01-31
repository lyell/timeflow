import {
  Box,
  Paper,
  Typography,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Divider,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';
import type { ColorTheme, CalculationType } from '../types/sp500';
import { getThemeLabel } from '../utils/colorMaps';

export interface SP500Controls {
  colorTheme: ColorTheme;
  animationSpeed: number;
  isPlaying: boolean;
  calculationType: CalculationType;
  currentDate?: string;
  autoLoop?: boolean;
  onRestart?: () => void;
}

interface ControlPanelProps {
  controls: SP500Controls;
  onControlChange: (key: keyof SP500Controls, value: any) => void;
}

const COLOR_THEMES: ColorTheme[] = ['red-green', 'blue-yellow', 'purple-cyan', 'monochrome'];

export const ControlPanel: React.FC<ControlPanelProps> = ({
  controls,
  onControlChange,
}) => {
  const handleSelectChange =
    (key: keyof SP500Controls) => (event: SelectChangeEvent) => {
      onControlChange(key, event.target.value);
    };

  const handleSliderChange =
    (key: keyof SP500Controls) =>
    (_event: Event, value: number | number[]) => {
      onControlChange(key, value as number);
    };

  return (
    <Paper
      elevation={3}
      sx={{
        p: 3,
        maxWidth: 320,
        width: '100%',
        position: 'fixed',
        bottom: 20,
        left: 20,
        backgroundColor: 'rgba(20, 20, 30, 0.95)',
        backdropFilter: 'blur(10px)',
        zIndex: 100,
      }}
    >
      <Typography variant="h6" gutterBottom>
        S&P 500 Visualization
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Market in Motion
      </Typography>

      <Divider sx={{ my: 2 }} />

      {/* Current Date Display */}
      {controls.currentDate && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="primary">
            Date: {controls.currentDate}
          </Typography>
        </Box>
      )}

      {/* Play/Pause and Restart Controls */}
      <Box sx={{ mb: 3, display: 'flex', gap: 1 }}>
        <Button
          variant={controls.isPlaying ? 'contained' : 'outlined'}
          size="small"
          onClick={() => onControlChange('isPlaying', !controls.isPlaying)}
          sx={{ flex: 1 }}
        >
          {controls.isPlaying ? 'Pause' : 'Play'}
        </Button>
        <Button
          variant="outlined"
          size="small"
          onClick={() => controls.onRestart?.()}
          sx={{ flex: 0.8 }}
        >
          Restart
        </Button>
      </Box>

      {/* Auto-loop Toggle */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="subtitle2">Auto-loop</Typography>
        <Button
          variant={controls.autoLoop ? 'contained' : 'outlined'}
          size="small"
          onClick={() => onControlChange('autoLoop', !controls.autoLoop)}
          sx={{ minWidth: '80px' }}
        >
          {controls.autoLoop ? 'On' : 'Off'}
        </Button>
      </Box>

      {/* Animation Speed Control */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Speed: {controls.animationSpeed.toFixed(1)}x
        </Typography>
        <Slider
          value={controls.animationSpeed}
          onChange={handleSliderChange('animationSpeed')}
          min={0.1}
          max={5}
          step={0.1}
          valueLabelDisplay="auto"
          valueLabelFormat={(value) => `${value.toFixed(1)}x`}
        />
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Calculation Type Toggle */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Change Type
        </Typography>
        <FormControl fullWidth size="small">
          <InputLabel>Calculation</InputLabel>
          <Select
            value={controls.calculationType}
            label="Calculation"
            onChange={handleSelectChange('calculationType')}
          >
            <MenuItem value="daily">Daily Change</MenuItem>
            <MenuItem value="cumulative">Cumulative</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Color Theme Control */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Color Theme
        </Typography>
        <FormControl fullWidth size="small">
          <InputLabel>Theme</InputLabel>
          <Select
            value={controls.colorTheme}
            label="Theme"
            onChange={handleSelectChange('colorTheme')}
          >
            {COLOR_THEMES.map((theme) => (
              <MenuItem key={theme} value={theme}>
                {getThemeLabel(theme)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Legend */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="caption" display="block" gutterBottom color="text.secondary">
          Color Legend:
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, fontSize: '12px', flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                backgroundColor: 'hsl(0, 70%, 50%)',
                borderRadius: '2px',
              }}
            />
            <span>Negative</span>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                backgroundColor: 'hsl(0, 0%, 40%)',
                borderRadius: '2px',
              }}
            />
            <span>Neutral</span>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                backgroundColor: 'hsl(120, 70%, 50%)',
                borderRadius: '2px',
              }}
            />
            <span>Positive</span>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
};
