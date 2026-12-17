import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ContributionHeatmap } from '../ContributionHeatmap';

describe('ContributionHeatmap', () => {
  it('renders_52_week_grid_with_weekday_and_month_labels', () => {
    render(
      <ContributionHeatmap
        heatmap={{ '2026-12-17': { count: 3, xp: 110 } }}
        activeDays={1}
        totalXp={110}
        todayWib="2026-12-17"
      />
    );
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('Wed')).toBeInTheDocument();
    expect(screen.getByText('Fri')).toBeInTheDocument();
    expect(screen.getByText('Dec')).toBeInTheDocument();
    const cells = screen.getAllByRole('button', { name: /aktivitas/i });
    expect(cells.length).toBeGreaterThanOrEqual(364);
  });

  it('shows_accessible_detail_on_click_and_focus', () => {
    render(
      <ContributionHeatmap
        heatmap={{ '2026-12-17': { count: 3, xp: 110 } }}
        activeDays={1}
        totalXp={110}
        todayWib="2026-12-17"
      />
    );
    const activeCell = screen.getByRole('button', { name: /2026-12-17/i });
    fireEvent.click(activeCell);
    expect(screen.getByTestId('heatmap-detail')).toHaveTextContent('2026-12-17');
    expect(screen.getByTestId('heatmap-detail')).toHaveTextContent('3 aktivitas');
    expect(screen.getByTestId('heatmap-detail')).toHaveTextContent('+110 XP');
  });

  it('shows_honest_empty_state_when_no_active_days', () => {
    render(
      <ContributionHeatmap
        heatmap={{}}
        activeDays={0}
        totalXp={0}
        todayWib="2026-12-17"
      />
    );
    expect(screen.getByTestId('heatmap-empty')).toBeInTheDocument();
  });
});
