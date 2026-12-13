import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Consultation from './Consultation';
import { renderPage } from './testUtils';

jest.mock('../utils/zoneWeather', () => ({ fetchZoneWeather: () => Promise.resolve(null) }));

test('opens a consultation form for a specialist', async () => {
  renderPage(<Consultation />);
  await userEvent.click(screen.getAllByRole('button', { name: 'Open Case' })[0]);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});