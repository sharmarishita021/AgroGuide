import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import FarmHub from './FarmHub';

jest.mock('../utils/zoneWeather', () => ({ fetchZoneWeather: () => Promise.resolve(null) }));

test('switches from Field Hub to Farm Services', async () => {
  const user = userEvent.setup();
  window.localStorage.clear();
  render(<MemoryRouter><AuthProvider><ToastProvider><FarmHub /></ToastProvider></AuthProvider></MemoryRouter>);
  await user.click(screen.getByRole('button', { name: 'Farm Services' }));
  expect(screen.getByRole('heading', { name: 'Kisan Machinery & Custom Hiring' })).toBeInTheDocument();
});
