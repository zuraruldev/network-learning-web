import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import { DashboardPage } from '../DashboardPage';
import { AuthPage } from '../AuthPage';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ user: null }),
    }))
  );
});

describe('Dashboard & Auth Pages', () => {
  it('renders_dashboard_with_heatmap_countdown_recommendations_and_zero_fake_ranks', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <DashboardPage />
        </AppProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Halo, Peserta Tamu/i)).toBeInTheDocument();
    expect(screen.getAllByText(/0 \/ 20 unit/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Rekomendasi Latihan Berikutnya/i)).toBeInTheDocument();
    expect(screen.getByText(/Aktivitas Belajar \(WIB\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/11 Jan 2027/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/globally/i)).not.toBeInTheDocument();

    const recCards = screen.getAllByTestId('recommended-card');
    expect(recCards).toHaveLength(4);

    // Interactive CORE-ARJUNA live topology lab on Dashboard
    expect(screen.getByText(/Uji Ping, Failover HSRP/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Putuskan CORE-1 \(HSRP Failover\)/i }));
    expect(screen.getByText(/Active \(Pri 100\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Uji SSH PC-MKT \(VTY ACL\)/i }));
    expect(screen.getByText(/PC-MKT \(V30\)/i)).toBeInTheDocument();
  });

  it('toggles_dashboard_track_between_penyisihan_and_final', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <DashboardPage />
        </AppProvider>
      </MemoryRouter>
    );

    const track2Btn = await screen.findByRole('button', { name: /Track 2: Final/i });
    fireEvent.click(track2Btn);
    expect(screen.getAllByText(/0 \/ 5 unit/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/PNETLab Cisco IOL/i).length).toBeGreaterThanOrEqual(1);
  });

  it('validates_register_form_and_includes_honeypot', async () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <AppProvider>
          <AuthPage initialMode="register" />
        </AppProvider>
      </MemoryRouter>
    );

    const usernameInput = await screen.findByLabelText(/Username/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    const submitBtn = screen.getByRole('button', { name: /Buat Akun ZuraNet/i });

    fireEvent.change(usernameInput, { target: { value: 'zura_net' } });
    fireEvent.change(passwordInput, { target: { value: '123' } });
    fireEvent.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent(/minimal 6 karakter/i);
    expect(document.querySelector('input[name="website"]')).toBeInTheDocument();
  });
});
