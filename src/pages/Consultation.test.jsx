import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Consultation from './Consultation';

jest.mock('../utils/zoneWeather', () => ({ fetchZoneWeather: () => Promise.resolve(null) }));

test('opens a consultation form for a specialist', async () => {
  const user = userEvent.setup();
  window.localStorage.clear();
  render(<MemoryRouter><AuthProvider><ToastProvider><Consultation /></ToastProvider></AuthProvider></MemoryRouter>);
  await user.click(screen.getAllByRole('button', { name: 'Open Case' })[0]);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Open Case with/ })).toBeInTheDocument();
});
