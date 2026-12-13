import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Profile from './Profile';
import { renderPage } from './testUtils';

test('opens the registration form', async () => {
  renderPage(<Profile />);
  await userEvent.click(screen.getByRole('button', { name: 'Register' }));
  expect(screen.getByLabelText(/Full Name/)).toBeInTheDocument();
});