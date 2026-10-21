import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { observeGraphicsContext } from '@core/performance/graphicsContext';

export function GraphicsContextMonitor({ changed }: { changed: (lost: boolean) => void }) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => observeGraphicsContext(canvas, changed), [canvas, changed]);
  return null;
}
