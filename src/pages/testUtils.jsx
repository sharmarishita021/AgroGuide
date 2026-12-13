import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

export function renderPage(page) {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>{page}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}
