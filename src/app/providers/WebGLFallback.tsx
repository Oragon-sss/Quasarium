export type FallbackReason = 'no-webgl' | 'context-lost' | 'scene-error';

const MESSAGES: Record<FallbackReason, string> = {
  'no-webgl': 'Ваш браузер не поддерживает WebGL, поэтому 3D-сцена недоступна.',
  'context-lost':
    'Графический контекст потерян. Ожидаем восстановления 3D; можно продолжать изучать карточки.',
  'scene-error': 'В 3D-сцене произошла ошибка.',
};

/**
 * Shown instead of the canvas. The point is not to apologise but to make clear
 * that the information itself is still available: the atlas keeps working
 * without 3D, just without the spatial navigation.
 */
export function WebGLFallback({ reason }: { reason: FallbackReason }) {
  return (
    <div className="app-fallback" role="alert">
      <h2>Атлас работает, 3D — нет</h2>
      <p>{MESSAGES[reason]}</p>
      <p>Все объекты и научные данные по-прежнему доступны через поиск, списки и карточки.</p>
    </div>
  );
}
