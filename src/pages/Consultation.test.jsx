import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Consultation from './Consultation';

jest.mock('../utils/zoneWeather', () => ({
  fetchZoneWeather: jest.fn().mockResolvedValue(null),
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
    jest.clearAllMocks();
  });

  test('opens a consultation form for a specialist', async () => {
    const user = userEvent.setup();
    renderConsultation();

    const [firstOpenCaseBtn] = screen.getAllByRole('button', { name: 'Open Case' });
    await user.click(firstOpenCaseBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Open Case with/ })).toBeInTheDocument();
  });

  test('filters agronomists by specialty', async () => {
    const user = userEvent.setup();
    renderConsultation();

    await user.selectOptions(
      screen.getByLabelText('Specialty'),
      'Post-Harvest Mandi Storage & Grading'
    );

    expect(screen.getByRole('heading', { name: 'Agronomists (2)' })).toBeInTheDocument();
    expect(screen.getByText('Dr. Harvinder Singh Brar')).toBeInTheDocument();
    expect(screen.getByText('Er. Vikramaditya Singh')).toBeInTheDocument();
  });
});
