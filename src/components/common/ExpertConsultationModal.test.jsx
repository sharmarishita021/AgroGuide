import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExpertConsultationModal from './ExpertConsultationModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

// Mock the contexts so the modal doesn't crash
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: { id: '123' },
    registeredConsultants: [],
    recordConsultation: jest.fn(),
  }),
}));
jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    showToast: jest.fn(),
  }),
}));

global.fetch = jest.fn(() => Promise.resolve({ ok: true }));

test('shows validation errors on empty submission', async () => {
  const user = userEvent.setup();
  render(<ExpertConsultationModal isOpen={true} onClose={() => {}} />);
  
  await user.click(screen.getByRole('button', { name: /Submit Consultation Request/i }));
  expect(screen.getByText('Farmer name is required.')).toBeInTheDocument();
});