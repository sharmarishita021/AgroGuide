// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, test, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Profile from './Profile';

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
  });

  test('opens the registration form', async () => {
    const user = userEvent.setup();
    renderProfile();

    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByRole('textbox', { name: /Full Name/ })).toBeInTheDocument();
  });
});