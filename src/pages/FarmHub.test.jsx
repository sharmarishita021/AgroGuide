import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FarmHub from './FarmHub';
import { renderPage } from './testUtils';

jest.mock('../utils/zoneWeather', () => ({ fetchZoneWeather: () => Promise.resolve(null) }));

test('switches from Field Hub to Farm Services', async () => {
  renderPage(<FarmHub />);
  await userEvent.click(screen.getByRole('button', { name: 'Farm Services' }));
  expect(screen.getByRole('heading', { name: 'Kisan Machinery & Custom Hiring' })).toBeInTheDocument();
});