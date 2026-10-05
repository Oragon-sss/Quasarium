import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '@app/App';

/**
 * jsdom has no WebGL, so these tests exercise the 2D fallback path — which is
 * exactly the path that has to keep working when a reader's browser cannot
 * render the scene (docs/08-accessibility.md).
 */
describe('application shell', () => {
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
});
