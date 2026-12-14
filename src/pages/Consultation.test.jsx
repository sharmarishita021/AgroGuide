// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Consultation from './Consultation';

vi.mock('../utils/zoneWeather', () => ({
  fetchZoneWeather: vi.fn().mockResolvedValue(null),
}));

const renderConsultation = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <Consultation />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );

describe('Consultation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  test('opens a consultation form for a specialist', async () => {
    const user = userEvent.setup();
    renderConsultation();

    const [firstOpenCaseBtn] = screen.getAllByRole('button', { name: 'Open Case' });
    await user.click(firstOpenCaseBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Open Case with/ })).toBeInTheDocument();
  });
});