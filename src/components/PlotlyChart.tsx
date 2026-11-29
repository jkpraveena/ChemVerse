import React, { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { useApp } from '../context/AppContext';

export interface PlotlyChartProps {
  data: Plotly.Data[];
  layout?: Partial<Plotly.Layout>;
  height?: number;
  className?: string;
}

export const PlotlyChart: React.FC<PlotlyChartProps> = ({
  data,
  layout = {},
  height = 360,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useApp();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const isDark = theme === 'dark';
    const textColor = isDark ? '#E2E8F0' : '#0F172A';
    const gridColor = isDark ? '#1E293B' : '#E2E8F0';
    const bgColor = isDark ? '#0F172A' : '#FFFFFF';

    const mergedLayout: Partial<Plotly.Layout> = {
      autosize: true,
      height,
      margin: { t: 42, r: 24, b: 52, l: 60 },
      paper_bgcolor: bgColor,
      plot_bgcolor: bgColor,
      font: {
        family: 'DM Sans, IBM Plex Mono, sans-serif',
        color: textColor,
        size: 12,
      },
      ...layout,
      xaxis: {
        gridcolor: gridColor,
        zerolinecolor: gridColor,
        ...(layout.xaxis ?? {}),
      },
      yaxis: {
        gridcolor: gridColor,
        zerolinecolor: gridColor,
        ...(layout.yaxis ?? {}),
      },
    };

    const config: Partial<Plotly.Config> = {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    };

    Plotly.react(el, data, mergedLayout, config);

    const handleResize = () => {
      if (el) Plotly.Plots.resize(el);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data, layout, height, theme]);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  return <div ref={containerRef} className={`w-full ${className}`} />;
};
