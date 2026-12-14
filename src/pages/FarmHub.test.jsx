// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import FarmHub from './FarmHub';

vi.mock('../utils/zoneWeather', () => ({
  fetchZoneWeather: vi.fn().mockResolvedValue(null),
}));

const renderFarmHub = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <FarmHub />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );

describe('FarmHub', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  test('switches from Field Hub to Farm Services', async () => {
    const user = userEvent.setup();
    renderFarmHub();

    await user.click(screen.getByRole('button', { name: 'Farm Services' }));

    expect(
      screen.getByRole('heading', { name: 'Kisan Machinery & Custom Hiring' })
    ).toBeInTheDocument();
  });
});