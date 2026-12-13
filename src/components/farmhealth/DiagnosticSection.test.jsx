import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DiagnosticSection from './DiagnosticSection';

global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({
      diagnosis: "Test Nitrogen Deficiency",
      recommendedN: "50 kg",
      recommendedP: "20 kg",
      recommendedK: "10 kg",
      additionalAdvice: "Add compost."
    }),
  })
);

test('validates form and shows error if crop is missing', async () => {
  const user = userEvent.setup();
  render(<DiagnosticSection />);
  
  await user.click(screen.getByRole('button', { name: 'Analyze' }));
  expect(screen.getByText('Please select a crop.')).toBeInTheDocument();
});