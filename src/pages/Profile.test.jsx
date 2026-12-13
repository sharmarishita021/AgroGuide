import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Profile from './Profile';

test('opens the registration form', async () => {
  const user = userEvent.setup();
  window.localStorage.clear();
  render(<MemoryRouter><AuthProvider><ToastProvider><Profile /></ToastProvider></AuthProvider></MemoryRouter>);
  await user.click(screen.getByRole('button', { name: 'Register' }));
  expect(screen.getByRole('textbox', { name: /Full Name/ })).toBeInTheDocument();
});
