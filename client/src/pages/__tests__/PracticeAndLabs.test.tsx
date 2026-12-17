import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import { PracticePage } from '../PracticePage';
import { CliTrainerPage } from '../CliTrainerPage';
import { VlsmArenaPage } from '../VlsmArenaPage';
import { StudyCasesPage } from '../StudyCasesPage';
import { KamusPage } from '../KamusPage';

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

describe('Practice Arena, CLI Trainer, VLSM, Study Cases & Kamus', () => {
  it('filters_practice_arena_and_shows_empty_filter_state', async () => {
    render(
      <MemoryRouter initialEntries={['/latihan']}>
        <AppProvider>
          <PracticePage />
        </AppProvider>
      </MemoryRouter>
    );

    const rows = await screen.findAllByTestId('challenge-row');
    expect(rows.length).toBeGreaterThanOrEqual(20);

    fireEvent.click(screen.getByRole('button', { name: /^Hard$/i }));
    const hardRows = screen.getAllByTestId('challenge-row');
    expect(hardRows.length).toBeGreaterThan(0);
    expect(hardRows.length).toBeLessThan(rows.length);

    fireEvent.click(screen.getByRole('button', { name: /^CCNA 1$/i }));
    expect(screen.getByText(/Tidak ada tantangan yang cocok/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filter/i }));
    expect(screen.getAllByTestId('challenge-row').length).toBe(rows.length);
  });

  it('runs_cli_trainer_commands_toggles_blind_mode_and_completes_drill', async () => {
    render(
      <MemoryRouter initialEntries={['/latihan/cli/cli-baseline-ssh']}>
        <AppProvider>
          <Routes>
            <Route path="/latihan/cli/:id" element={<CliTrainerPage />} />
          </Routes>
        </AppProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Baseline Hardening/i)).toBeInTheDocument();
    const blindBtn = screen.getByRole('button', { name: /Mode Zero-AI/i });
    fireEvent.click(blindBtn);
    expect(screen.getByText(/Mode Zero-AI Aktif/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/Perintah Cisco IOS/i);
    const cmds = [
      'en',
      'conf t',
      'hostname SW-ACC',
      'no ip domain-lookup',
      'ip domain-name netcomp.local',
      'crypto key generate rsa',
      '2048',
      'ip ssh version 2',
      'do wr',
    ];
    for (const cmd of cmds) {
      fireEvent.change(input, { target: { value: cmd } });
      fireEvent.submit(input.closest('form')!);
    }

    expect(await screen.findByText(/Semua Target CLI Lulus/i)).toBeInTheDocument();
  });

  it('analyzes_cidr_in_vlsm_learning_mode_and_starts_speed_drill', async () => {
    render(
      <MemoryRouter initialEntries={['/latihan/vlsm']}>
        <AppProvider>
          <VlsmArenaPage />
        </AppProvider>
      </MemoryRouter>
    );

    const input = await screen.findByLabelText(/IP \/ Prefix CIDR/i);
    fireEvent.change(input, { target: { value: '10.10.10.75/26' } });
    expect(screen.getByText('10.10.10.64/26')).toBeInTheDocument();
    expect(screen.getAllByText('0.0.0.63').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /Speed Drill/i }));
    fireEvent.click(screen.getByRole('button', { name: /Mulai 5 Soal/i }));
    expect(screen.getByText(/Soal 1 \/ 5/i)).toBeInTheDocument();
  });

  it('locks_study_case_solution_behind_spoiler_gate_and_searches_kamus', async () => {
    render(
      <MemoryRouter initialEntries={['/study-cases']}>
        <AppProvider>
          <StudyCasesPage />
        </AppProvider>
      </MemoryRouter>
    );

    expect((await screen.findAllByText(/SC-01/i)).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/ip helper-address 10\.10\.50\.10/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Buka Kunci Solusi/i }));
    expect(screen.getByText(/ip helper-address 10\.10\.50\.10/i)).toBeInTheDocument();
  });

  it('searches_kamus_and_handles_empty_search', async () => {
    render(
      <MemoryRouter initialEntries={['/kamus']}>
        <AppProvider>
          <KamusPage />
        </AppProvider>
      </MemoryRouter>
    );

    const search = await screen.findByLabelText(/Cari istilah/i);
    fireEvent.change(search, { target: { value: 'WLC-3504' } });
    expect(screen.getAllByText(/WLC-3504/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.change(search, { target: { value: 'tidak-ada-istilah-xyz' } });
    expect(screen.getByText(/Istilah tidak ditemukan/i)).toBeInTheDocument();
  });
});
