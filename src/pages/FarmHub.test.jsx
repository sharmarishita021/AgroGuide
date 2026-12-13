import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FarmHub from './FarmHub';
import { renderPage } from './testUtils';

jest.mock('../utils/zoneWeather', () => ({ fetchZoneWeather: jest.fn().mockResolvedValue(null) }));

test('switches from Field Hub to Farm Services', async () => {
  const user = userEvent.setup();
  renderPage(<FarmHub />);
  await user.click(screen.getByRole('button', { name: 'Farm Services' }));
  expect(screen.getByRole('heading', { name: 'Kisan Machinery & Custom Hiring' })).toBeInTheDocument();
});
