import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SustainableMethods from './SustainableMethods';

test('opens the Water Scarcity detail view and calculates savings', async () => {
  const user = userEvent.setup();
  render(<SustainableMethods />);
  
  await user.click(screen.getByRole('button', { name: /Water Scarcity/i }));
  expect(screen.getByText(/Calculate Your Potential Savings/i)).toBeInTheDocument();
  expect(screen.getByText('40,000 L')).toBeInTheDocument();
});