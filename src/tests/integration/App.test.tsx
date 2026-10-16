import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@app/App';
import { engine, useEngineStore } from '@core/engine/engineStore';

beforeEach(async () => {
  useEngineStore.getState().setContinuousPrototype(false);
  window.history.replaceState(null, '', '/');
  useEngineStore.getState().setRendererAttached(false);
  await engine.resetView();
  useEngineStore.getState().setHovered(null);
});

/**
 * jsdom has no WebGL, so these tests exercise the 2D fallback path — which is
 * exactly the path that has to keep working when a reader's browser cannot
 * render the scene (docs/08-accessibility.md).
 */
describe('application shell', () => {
  it('offers a reversible illustrated surface with source attribution in the continuous fallback', () => {
    useEngineStore.getState().setContinuousPrototype(true);
    window.history.replaceState(null, '', '/earth/detail');
    render(<App />);
    const selector = screen.getByRole('combobox', { name: 'Стиль поверхности' });
    expect(selector).toHaveValue('illustrated');
    expect(screen.getByText(/Пробный иллюстративный вид/)).toBeInTheDocument();
    fireEvent.change(selector, { target: { value: 'map' } });
    expect(selector).toHaveValue('map');
    expect(screen.queryByText(/Пробный иллюстративный вид/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Blue Marble Next Generation' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/earth/detail');
    fireEvent.change(selector, { target: { value: 'illustrated' } });
    expect(screen.getByText(/Пробный иллюстративный вид/)).toBeInTheDocument();
  });
  it('nests the Moon under Earth and marks only the selected body current', async () => {
    useEngineStore.getState().setContinuousPrototype(true);
    render(<App />);
    const nested = screen.getByRole('list', { name: 'Спутники Земли' });
    fireEvent.click(within(nested).getByRole('button', { name: 'Луна' }));
    await waitFor(() => expect(window.location.pathname).toBe('/earth/moon'));
    expect(within(nested).getByRole('button', { name: 'Луна' })).toHaveAttribute('aria-current', 'true');
    const nav = screen.getByRole('navigation', { name: 'Навигация по объектам' });
    expect(within(nav).getByRole('button', { name: 'Земля' })).not.toHaveAttribute('aria-current');
    expect(screen.queryByRole('heading', { name: 'Основные спутники' })).not.toBeInTheDocument();
  });
  it('separates body selection from the Earth Moon system overview', async () => {
    useEngineStore.getState().setContinuousPrototype(true);
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Навигация по объектам' });
    fireEvent.click(within(nav).getByRole('button', { name: 'Земля' }));
    await waitFor(() => expect(window.location.pathname).toBe('/earth/detail'));
    fireEvent.click(screen.getByRole('button', { name: 'Система Земля—Луна' }));
    await waitFor(() => expect(window.location.pathname).toBe('/earth'));
    expect(screen.getByRole('status')).toHaveTextContent('Земля и Луна');
    fireEvent.click(screen.getByRole('button', { name: 'Рассмотреть Землю' }));
    await waitFor(() => expect(window.location.pathname).toBe('/earth/detail'));
  });
  it('repeated menu selection closes the compact panel and matches search and keyboard', async () => {
    useEngineStore.getState().setContinuousPrototype(true);
    render(<App />);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Объекты' }));
      const nav = screen.getByRole('navigation', { name: 'Навигация по объектам' });
      fireEvent.click(within(nav).getByRole('button', { name: 'Земля' }));
      await waitFor(() => expect(window.location.pathname).toBe('/earth/detail'));
      expect(nav).not.toHaveClass('mobile-panel-open');
      expect(screen.getByRole('main')).toHaveFocus();
    }
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'earth' } });
    fireEvent.click(screen.getByRole('button', { name: 'Земля Планета' }));
    await waitFor(() => expect(window.location.pathname).toBe('/earth/detail'));
    act(() => useEngineStore.getState().setHovered('sun'));
    fireEvent.keyDown(screen.getByRole('main'), { key: 'Enter' });
    await waitFor(() => expect(window.location.pathname).toBe('/sun'));
    expect(screen.getByRole('status')).not.toHaveTextContent('наведено');
  });
  it('restricts the continuous fallback, search and menu to three active bodies', () => {
    useEngineStore.getState().setContinuousPrototype(true);
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Непрерывная сцена');
    expect(screen.getByRole('button', { name: /^Луна$/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Юпитер$/ })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'europa' } });
    expect(screen.queryByRole('button', { name: 'Европа Спутник · Юпитер' })).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Атлас работает');
  });
  it('restores a continuous Sun deep link and keeps scientific presentation disclosure', () => {
    useEngineStore.getState().setContinuousPrototype(true);
    window.history.replaceState(null, '', '/sun');
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Солнце');
    expect(screen.getByText(/не в реальном масштабе/)).toBeInTheDocument();
  });
  it('has no legacy map rotation slider in body detail', () => {
    window.history.replaceState(null, '', '/earth/detail');
    render(<App />);
    expect(screen.queryByRole('slider', { name: 'Поворот карты' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Учебный свет' })).toBeInTheDocument();
  });
  it('renders the three-panel layout', () => {
    render(<App />);

    expect(screen.getByText('QUASARIUM')).toBeInTheDocument();
    expect(screen.getByLabelText('Навигация по объектам')).toBeInTheDocument();
    expect(screen.getByLabelText('Карточка объекта')).toBeInTheDocument();
  });

  it('starts at the solar system scale', () => {
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Солнечная система');
  });

  it('falls back gracefully when WebGL is unavailable', () => {
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent('Атлас работает, 3D — нет');
  });

  it('lists every planet as a reachable control, not only as a shape in the scene', () => {
    render(<App />);

    for (const name of ['Меркурий', 'Венера', 'Земля', 'Марс', 'Юпитер', 'Сатурн', 'Уран', 'Нептун']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('admits that the view is not to scale', () => {
    render(<App />);
    expect(screen.getByText(/Расстояния сжаты/)).toBeInTheDocument();
  });

  it('offers no way back from the top level, because there is none', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: 'Назад' })).toBeDisabled();
  });
  it('toggles the compact navigation and closes it with Escape without navigating', () => {
    render(<App />);
    const opener = screen.getByRole('button', { name: 'Объекты' });
    fireEvent.click(opener);
    expect(opener).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Навигация по объектам')).toHaveClass('mobile-panel-open');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(opener).toHaveAttribute('aria-expanded', 'false');
    expect(opener).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Солнечная система');
  });
  it('switches between the compact panels and offers an explicit close control', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Объекты' }));
    fireEvent.click(screen.getByRole('button', { name: 'Карточка' }));
    expect(screen.getByLabelText('Навигация по объектам')).not.toHaveClass('mobile-panel-open');
    expect(screen.getByLabelText('Карточка объекта')).toHaveClass('mobile-panel-open');
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть карточку' }));
    expect(screen.getByLabelText('Карточка объекта')).not.toHaveClass('mobile-panel-open');
  });
  it('searches the whole catalogue in either language and restores the list after clearing', () => {
    render(<App />);
    const input = screen.getByRole('searchbox', { name: 'Найти объект' });
    fireEvent.change(input, { target: { value: '  EUROPA  ' } });
    expect(screen.getByRole('button', { name: 'Европа Спутник · Юпитер' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Земля' })).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'Земля' } });
    expect(screen.getByRole('button', { name: 'Земля Планета' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }));
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Земля' })).toBeInTheDocument();
  });
  it('shows an honest empty result without changing the scene', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'несуществующий объект' } });
    expect(screen.getByText(/Ничего не найдено/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Солнечная система');
    expect(screen.getByText(/список спутников неполный/)).toBeInTheDocument();
  });
  it('opens a moon directly and closes the compact panel even on repeated selection', async () => {
    render(<App />);
    for (let index = 0; index < 2; index++) {
      fireEvent.click(screen.getByRole('button', { name: 'Объекты' }));
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'europa' } });
      fireEvent.click(screen.getByRole('button', { name: 'Европа Спутник · Юпитер' }));
      await waitFor(() => expect(window.location.pathname).toBe('/jupiter/europa'));
      expect(screen.getByLabelText('Навигация по объектам')).not.toHaveClass('mobile-panel-open');
      expect(screen.getByRole('searchbox')).toHaveValue('');
      expect(screen.getByRole('main')).toHaveFocus();
    }
  });
  it('returns to solar scale when finding the Sun from a moon detail', async () => {
    window.history.replaceState(null, '', '/saturn/titan');
    render(<App />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'sun' } });
    fireEvent.click(screen.getByRole('button', { name: 'Солнце Звезда' }));
    await waitFor(() => expect(engine.getState().focusedId).toBe('sun'));
    expect(engine.getState().level).toBe('SOLAR_SYSTEM');
    expect(window.location.pathname).toBe('/');
  });
  it('does not hijack Enter on a native result button for a stale scene hover', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'earth' } });
    const result = screen.getByRole('button', { name: 'Земля Планета' });
    act(() => useEngineStore.getState().setHovered('saturn'));
    expect(fireEvent.keyDown(result, { key: 'Enter' })).toBe(true);
    expect(engine.getState().focusedId).toBeNull();
  });
});
