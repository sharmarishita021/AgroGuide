import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Consultation from './Consultation';
import { renderPage } from './testUtils';

jest.mock('../utils/zoneWeather', () => ({ fetchZoneWeather: jest.fn().mockResolvedValue(null) }));

test('opens a consultation form for a specialist', async () => {
  const user = userEvent.setup();
  renderPage(<Consultation />);
  await user.click(screen.getAllByRole('button', { name: 'Open Case' })[0]);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});
