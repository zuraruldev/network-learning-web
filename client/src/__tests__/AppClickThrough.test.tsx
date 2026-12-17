import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, '', '/');
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ user: null }),
    }))
  );
});

describe('Full App Interactive Click-Through (Antislop R-26 / R-32 / R-34 / R-35)', () => {
  it('clicks_through_all_nav_routes_theme_toggle_mobile_menu_and_key_controls', async () => {
    render(<App />);

    // 1. Dashboard loads
    expect(await screen.findByText(/Halo, Peserta Tamu/i)).toBeInTheDocument();

    // 2. Theme toggle Dark <-> Light updates data-mode cleanly
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    const themeBtn = screen.getByRole('button', { name: /Ganti ke Mode Terang/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: /Ganti ke Mode Gelap/i }));
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');

    // 3. Mobile menu opens and closes with Escape
    const menuBtn = screen.getByRole('button', { name: /^Menu$/i });
    fireEvent.click(menuBtn);
    expect(screen.getByRole('navigation', { name: /Navigasi Mobile/i })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('navigation', { name: /Navigasi Mobile/i })).not.toBeInTheDocument();

    // 4. Navigate to Belajar -> Module -> Visualizer
    fireEvent.click(screen.getAllByRole('link', { name: /^Belajar$/i })[0]);
    expect(await screen.findByText(/Belajar Jaringan dari Nol/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Model OSI, TCP\/IP/i));
    expect(await screen.findByText(/Inspeksi Alur Paket/i)).toBeInTheDocument();

    // 5. Navigate to Latihan -> CLI Trainer -> Running Config Modal Escape
    fireEvent.click(screen.getAllByRole('link', { name: /^Latihan$/i })[0]);
    expect(await screen.findByText(/Latihan Zero-AI/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/02\. VLAN & Trunk 802\.1Q/i));
    expect(await screen.findByText(/Konsol Simulasi/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /show running-config/i }));
    expect(screen.getByRole('dialog', { name: /Running Config Simulasi/i })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // 6. Navigate to Study Cases & Kamus & Login
    fireEvent.click(screen.getAllByRole('link', { name: /^Study Cases$/i })[0]);
    expect(await screen.findByText(/Study Cases NETCOMP 5\.0/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('link', { name: /^Kamus & CLI$/i })[0]);
    expect(await screen.findByText(/Kamus Perangkat, Istilah/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('link', { name: /^Masuk$/i })[0]);
    expect(await screen.findByText(/Masuk ke ZuraNet/i)).toBeInTheDocument();
  }, 15000);
});
