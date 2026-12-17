import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../context/AppContext';
import { StudyCasesPage } from '../pages/StudyCasesPage';
import { ProfilePage } from '../pages/ProfilePage';

beforeEach(() => {
  localStorage.clear();
});

describe('Async Auth Hydration Regression Tests (Critical #1 & #2)', () => {
  it('hydrates_saved_study_case_checkboxes_and_merges_without_wiping_prior_tasks', async () => {
    const recordedBodies: unknown[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === '/api/auth/me') {
          await new Promise((r) => setTimeout(r, 20));
          return {
            ok: true,
            json: async () => ({
              user: { id: 1, username: 'zzura', displayName: 'Zzura', avatarMotif: 'switch', createdAt: 1 },
            }),
          };
        }
        if (url === '/api/progress/summary') {
          return {
            ok: true,
            json: async () => ({
              totalXp: 15,
              currentStreak: 1,
              longestStreak: 1,
              activeDays: 1,
              todayWib: '2026-12-17',
              heatmap: { '2026-12-17': { count: 1, xp: 15 } },
              items: [
                {
                  itemType: 'study_case',
                  itemId: 'sc-01',
                  status: 'in_progress',
                  bestScore: 20,
                  attempts: 1,
                  metadata: { checked: { 'sc1-t1': true } },
                  updatedAt: 1,
                },
              ],
              recentActivities: [],
            }),
          };
        }
        if (url === '/api/progress/record') {
          const parsed = JSON.parse(String(init?.body || '{}'));
          recordedBodies.push(parsed);
          return {
            ok: true,
            json: async () => ({
              xpEarned: 15,
              summary: {
                totalXp: 30,
                currentStreak: 1,
                longestStreak: 1,
                activeDays: 1,
                todayWib: '2026-12-17',
                heatmap: { '2026-12-17': { count: 2, xp: 30 } },
                items: [
                  {
                    itemType: 'study_case',
                    itemId: 'sc-01',
                    status: 'in_progress',
                    bestScore: 40,
                    attempts: 2,
                    metadata: parsed.metadata,
                    updatedAt: 2,
                  },
                ],
                recentActivities: [],
              },
            }),
          };
        }
        return { ok: true, json: async () => ({}) };
      })
    );

    render(
      <MemoryRouter initialEntries={['/study-cases']}>
        <AppProvider>
          <StudyCasesPage />
        </AppProvider>
      </MemoryRouter>
    );

    const task1 = (await screen.findByLabelText(/Buat VLAN 10 \(IT\)/i)) as HTMLInputElement;
    expect(task1.checked).toBe(true);

    const task2 = screen.getByLabelText(/Konfigurasi trunk 802\.1Q/i) as HTMLInputElement;
    fireEvent.click(task2);

    await waitFor(() => expect(recordedBodies.length).toBe(1));
    const body = recordedBodies[0] as { metadata: { checked: Record<string, boolean> } };
    expect(body.metadata.checked['sc1-t1']).toBe(true);
    expect(body.metadata.checked['sc1-t2']).toBe(true);
  });

  it('hydrates_profile_form_with_saved_displayName_and_avatarMotif_without_reset', async () => {
    const patchBodies: unknown[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === '/api/auth/me') {
          await new Promise((r) => setTimeout(r, 20));
          return {
            ok: true,
            json: async () => ({
              user: { id: 1, username: 'zzura', displayName: 'Zura NetOps', avatarMotif: 'shield', createdAt: 1 },
            }),
          };
        }
        if (url === '/api/progress/summary') {
          return {
            ok: true,
            json: async () => ({
              totalXp: 0,
              currentStreak: 0,
              longestStreak: 0,
              activeDays: 0,
              todayWib: '2026-12-17',
              heatmap: {},
              items: [],
              recentActivities: [],
            }),
          };
        }
        if (url === '/api/auth/profile') {
          const parsed = JSON.parse(String(init?.body || '{}'));
          patchBodies.push(parsed);
          return {
            ok: true,
            json: async () => ({
              user: { id: 1, username: 'zzura', displayName: parsed.displayName, avatarMotif: parsed.avatarMotif, createdAt: 1 },
            }),
          };
        }
        return { ok: true, json: async () => ({}) };
      })
    );

    render(
      <MemoryRouter initialEntries={['/profil']}>
        <AppProvider>
          <ProfilePage />
        </AppProvider>
      </MemoryRouter>
    );

    const nameInput = (await screen.findByLabelText(/Nama Tampilan/i)) as HTMLInputElement;
    expect(nameInput.value).toBe('Zura NetOps');

    const shieldBtn = screen.getByRole('button', { name: /ACL Shield/i });
    expect(shieldBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(nameInput, { target: { value: 'Zura Comp' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Perubahan/i }));

    await waitFor(() => expect(patchBodies.length).toBe(1));
    expect((patchBodies[0] as { avatarMotif: string }).avatarMotif).toBe('shield');
  });
});
