import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FarmHealth from './FarmHealth';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext'; // Import this just in case

jest.mock('../hooks/useWeather', () => ({
  useWeather: () => ({
    data: {
      current: { temperature: 15, condition: 'Sunny', humidity: 78, windSpeed: 6.4, soilMoisture: 0.24, et0: 1.5 },
      daily: [{ date: '2026-12-13', maxTemp: 18, minTemp: 10, rainSum: 0, rainProb: 0 }],
      alerts: []
    },
    loading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock('../data/imagesData', () => ({
  IMAGES: {
    heroes: { farmHealth: 'mock-image.jpg' },
    tools: { soilCalculator: 'mock-soil.jpg', symptomChecker: 'mock-symptom.jpg' }
  },
  getCropImage: jest.fn(() => 'mock-crop-image.jpg')
}));

// Helper function to wrap with providers
const renderWithProviders = (ui) => {
  return render(
    <ToastProvider>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </ToastProvider>
  );
};

describe('FarmHealth Dashboard Integration', () => {
  test('renders the main header and tab navigation', () => {
    renderWithProviders(<FarmHealth onOpenConsultation={() => {}} />);
    expect(screen.getByRole('heading', { name: /Farm Health & Sustainable Agriculture/i })).toBeInTheDocument();
  });

  test('switches tabs correctly from Climate to Diagnostics', async () => {
    const user = userEvent.setup();
    renderWithProviders(<FarmHealth onOpenConsultation={() => {}} />);
    
    await user.click(screen.getByRole('button', { name: /Diagnostics & Soil Nutrition/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/PRECISION FIELD TOOLS/i)).toBeInTheDocument();
    });
  });
});