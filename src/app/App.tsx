import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ErrorBoundary } from '@app/providers/ErrorBoundary';
import { WebGLFallback } from '@app/providers/WebGLFallback';
import { isWebGLAvailable } from '@core/performance/webglSupport';
import { enter, INITIAL_SCALE_STATE, zoomOut, type ScaleState } from '@core/scale/scaleLevel';
import './App.css';

/**
 * Application shell.
 *
 * Bootstrap stage (O-002): the three-panel layout and a live Canvas exist, the
 * scale vocabulary is wired to real state, and the WebGL fallback path works.
 * Everything visual is a placeholder owned by Kimi from phase 6 onward.
 */
export function App() {
  const [scale, setScale] = useState<ScaleState>(INITIAL_SCALE_STATE);
  const webglAvailable = isWebGLAvailable();

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <span className="app-logo">QUASARIUM</span>
        <span className="app-tagline">интерактивный атлас Солнечной системы</span>
      </header>

      <div className="app-body">
        <nav className="app-sidebar" aria-label="Навигация по объектам">
          <p className="app-placeholder">Навигация появится в фазе 9</p>
        </nav>

        <main className="app-scene">
          <ErrorBoundary fallback={<WebGLFallback reason="scene-error" />}>
            {webglAvailable ? (
              <Canvas
                camera={{ fov: 45, position: [0, 2, 6] }}
                dpr={[1, 1.5]}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <ambientLight intensity={0.15} />
                <pointLight position={[6, 3, 4]} intensity={40} color="#ff7a18" />
                <mesh>
                  <sphereGeometry args={[1, 48, 48]} />
                  <meshStandardMaterial color="#6b35ff" roughness={0.7} />
                </mesh>
              </Canvas>
            ) : (
              <WebGLFallback reason="no-webgl" />
            )}
          </ErrorBoundary>

          <div className="app-scene-status" role="status">
            Уровень: <strong>{scale.level}</strong>
            {scale.path.length > 0 && <> · путь: {scale.path.join(' / ')}</>}
          </div>

          <div className="app-scene-controls">
            <button type="button" onClick={() => setScale((state) => enter(state, 'placeholder'))}>
              Войти глубже
            </button>
            <button type="button" onClick={() => setScale((state) => zoomOut(state))}>
              Назад
            </button>
          </div>
        </main>

        <aside className="app-inspector" aria-label="Карточка объекта">
          <p className="app-placeholder">Инспектор появится в фазе 8</p>
        </aside>
      </div>
    </div>
  );
}
