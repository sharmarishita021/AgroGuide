import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Profile from './Profile';

jest.mock('../utils/zoneWeather', () => ({
  fetchZoneWeather: jest.fn().mockResolvedValue(null),
}));

const renderProfile = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <Profile />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );

describe('Profile', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
  });

  test('opens the registration form', async () => {
    const user = userEvent.setup();
    renderProfile();

    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByRole('textbox', { name: /Full Name/ })).toBeInTheDocument();
  });

  test('signs in with a demo account', async () => {
    const user = userEvent.setup();
    renderProfile();

    await user.type(screen.getByLabelText(/Email \/ Phone/), '9876501234');
    await user.type(screen.getByLabelText(/Password/), 'password123');
    const [, submitBtn] = screen.getAllByRole('button', { name: 'Sign In' });
    await user.click(submitBtn);

    expect(screen.getByRole('heading', { name: 'Ramesh Kumar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign Out' })).toBeInTheDocument();
  });
});
