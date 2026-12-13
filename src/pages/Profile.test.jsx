import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Profile from './Profile';
import { renderPage } from './testUtils';

test('opens the registration form', async () => {
  const user = userEvent.setup();
  renderPage(<Profile />);
  await user.click(screen.getByRole('button', { name: 'Register' }));
  expect(screen.getByLabelText(/Full Name/)).toBeInTheDocument();
});
