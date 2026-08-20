import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '@app/App';

describe('application shell', () => {
  it('renders the three-panel layout', () => {
    render(<App />);

    expect(screen.getByText('QUASARIUM')).toBeInTheDocument();
    expect(screen.getByLabelText('Навигация по объектам')).toBeInTheDocument();
    expect(screen.getByLabelText('Карточка объекта')).toBeInTheDocument();
  });

  it('starts at the solar system scale', () => {
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('SOLAR_SYSTEM');
  });

  it('falls back gracefully when WebGL is unavailable in jsdom', () => {
    render(<App />);
    // jsdom has no WebGL context, so the fallback path is the one under test here.
    expect(screen.getByRole('alert')).toHaveTextContent('Атлас работает, 3D — нет');
  });
});
