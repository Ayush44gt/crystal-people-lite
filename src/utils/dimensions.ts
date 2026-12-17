import type { DimensionKey } from '../../shared/scoring';

export const DIMENSION_COLOR: Record<DimensionKey, string> = {
  output_quality: 'bg-dim-quality',
  attendance: 'bg-dim-attendance',
  teamwork: 'bg-dim-teamwork',
};

export const DIMENSION_HEX: Record<DimensionKey, string> = {
  output_quality: '#2383a9',
  attendance: '#7c6fd6',
  teamwork: '#d98a3d',
};
