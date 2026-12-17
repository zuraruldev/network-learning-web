import { describe, it, expect } from 'vitest';
import {
  MODULES,
  TRACK1_MODULES,
  TRACK2_MODULES,
  PENYISIHAN_TOTAL,
  FINAL_TOTAL,
} from '../modules';
import { CLI_DRILLS } from '../cliDrills';
import { QUIZ_CHALLENGES } from '../quizzes';
import { STUDY_CASES } from '../studyCases';
import { KAMUS_ENTRIES, PT_GOLDEN_RULES, CLI_CHEATSHEET_BLOCKS } from '../kamus';
import { createCliSession, executeCliLine } from '../../engines/iosCli';

describe('NETCOMP 5.0 Datasets Integrity', () => {
  it('matches_exact_curriculum_unit_counts', () => {
    expect(TRACK1_MODULES).toHaveLength(16);
    expect(TRACK2_MODULES).toHaveLength(4);
    expect(MODULES).toHaveLength(20);
    expect(STUDY_CASES.filter((s) => s.track === 'penyisihan')).toHaveLength(4);
    expect(STUDY_CASES.filter((s) => s.track === 'final')).toHaveLength(1);
    expect(PENYISIHAN_TOTAL).toBe(20);
    expect(FINAL_TOTAL).toBe(5);
    expect(CLI_DRILLS).toHaveLength(10);
    expect(QUIZ_CHALLENGES).toHaveLength(12);
    expect(KAMUS_ENTRIES.length).toBeGreaterThanOrEqual(18);
    expect(PT_GOLDEN_RULES).toHaveLength(5);
    expect(CLI_CHEATSHEET_BLOCKS.length).toBeGreaterThanOrEqual(5);
    const qnaMod = TRACK2_MODULES.find((m) => m.slug === 'final-presentation-qna');
    expect(qnaMod?.visualizer.type).toBe('flashcards');
    if (qnaMod?.visualizer.type === 'flashcards') {
      expect(qnaMod.visualizer.cards.length).toBeGreaterThanOrEqual(35);
    }
  });

  it('validates_unique_ids_and_valid_micro_quizzes', () => {
    const slugs = new Set(MODULES.map((m) => m.slug));
    expect(slugs.size).toBe(MODULES.length);

    for (const mod of MODULES) {
      expect(mod.analogy.trim().length).toBeGreaterThan(20);
      expect(mod.microQuiz.length).toBeGreaterThanOrEqual(2);
      for (const q of mod.microQuiz) {
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.trim().length).toBeGreaterThan(10);
      }
    }

    for (const quiz of QUIZ_CHALLENGES) {
      expect(quiz.questions.length).toBeGreaterThanOrEqual(2);
      for (const q of quiz.questions) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      }
    }
  });

  it('replays_every_cli_drill_solution_cleanly_through_iosCli', () => {
    for (const drill of CLI_DRILLS) {
      let state = createCliSession(drill);
      let finalResult;
      for (const cmd of drill.solutionCommands) {
        const res = executeCliLine(state, cmd, drill);
        expect(res.status, `Drill ${drill.id} failed at "${cmd}": ${res.outputLines.join(' ')}`).not.toBe('error');
        expect(res.status, `Drill ${drill.id} hit trap at "${cmd}": ${res.outputLines.join(' ')}`).not.toBe('trap');
        state = res.nextState;
        finalResult = res;
      }
      expect(finalResult?.allComplete, `Drill ${drill.id} incomplete goals`).toBe(true);
    }
  });

  it('contains_zero_em_dashes_anywhere_in_datasets', () => {
    const serialized = JSON.stringify({
      MODULES,
      CLI_DRILLS,
      QUIZ_CHALLENGES,
      STUDY_CASES,
      KAMUS_ENTRIES,
      PT_GOLDEN_RULES,
      CLI_CHEATSHEET_BLOCKS,
    });
    expect(serialized).not.toContain('\u2014');
  });
});
