import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import FarmHub from './FarmHub';

jest.mock('../utils/zoneWeather', () => ({
  fetchZoneWeather: jest.fn().mockResolvedValue(null),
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
    jest.clearAllMocks();
  });

  test('switches from Field Hub to Farm Services', async () => {
    const user = userEvent.setup();
    renderFarmHub();

    await user.click(screen.getByRole('button', { name: 'Farm Services' }));

    expect(
      screen.getByRole('heading', { name: 'Kisan Machinery & Custom Hiring' })
    ).toBeInTheDocument();
  });

  test('updates residue estimate when acres change', async () => {
    const user = userEvent.setup();
    renderFarmHub();

    const acresInput = screen.getByLabelText('Acres');
    await user.clear(acresInput);
    await user.type(acresInput, '5');

    expect(screen.getByText('12 T (5 Ac)')).toBeInTheDocument();
  });
});
