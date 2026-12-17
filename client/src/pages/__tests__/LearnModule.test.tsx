import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import { LearnPage } from '../LearnPage';
import { ModuleViewPage } from '../ModuleViewPage';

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

describe('Interactive Learn Catalog & Module View', () => {
  it('renders_track1_16_modules_and_switches_to_track2_4_modules', async () => {
    render(
      <MemoryRouter initialEntries={['/belajar']}>
        <AppProvider>
          <LearnPage />
        </AppProvider>
      </MemoryRouter>
    );

    const t1Cards = await screen.findAllByTestId('module-card');
    expect(t1Cards).toHaveLength(16);

    const track2Tab = screen.getByRole('button', { name: /Track 2: Final/i });
    fireEvent.click(track2Tab);
    const t2Cards = screen.getAllByTestId('module-card');
    expect(t2Cards).toHaveLength(4);
  });

  it('steps_packet_walk_visualizer_and_completes_micro_quiz', async () => {
    render(
      <MemoryRouter initialEntries={['/belajar/ccna1-osi-packet']}>
        <AppProvider>
          <Routes>
            <Route path="/belajar/:slug" element={<ModuleViewPage />} />
          </Routes>
        </AppProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Model OSI, TCP\/IP/i)).toBeInTheDocument();
    const nextBtn = screen.getByRole('button', { name: /Langkah Berikutnya/i });
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    expect(screen.getByTestId('packet-ttl')).toHaveTextContent('63');

    // Answer both micro-quiz questions accurately
    fireEvent.click(screen.getByLabelText(/Tidak mengubah MAC, IP, maupun TTL/i));
    fireEvent.click(screen.getByLabelText(/layanan SSH pada port 22 sedang tertutup/i));
    fireEvent.click(screen.getByRole('button', { name: /Periksa Jawaban & Tandai Selesai/i }));

    expect(await screen.findByText(/Modul Selesai/i)).toBeInTheDocument();
  });
});
