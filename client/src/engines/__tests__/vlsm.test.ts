import { describe, it, expect } from 'vitest';
import {
  analyzeCidr,
  allocateVlsm,
  generateVlsmQuestion,
  checkVlsmAnswer,
} from '../vlsm';

describe('VLSM & IPv4 Subnetting Engine', () => {
  it('analyzes_slash_26_and_slash_30_accurately', () => {
    const r26 = analyzeCidr('10.10.10.75/26');
    expect(r26.ok).toBe(true);
    if (!r26.ok) return;
    expect(r26.data.networkAddress).toBe('10.10.10.64');
    expect(r26.data.broadcastAddress).toBe('10.10.10.127');
    expect(r26.data.firstHost).toBe('10.10.10.65');
    expect(r26.data.lastHost).toBe('10.10.10.126');
    expect(r26.data.usableHosts).toBe(62);
    expect(r26.data.subnetMask).toBe('255.255.255.192');
    expect(r26.data.wildcardMask).toBe('0.0.0.63');
    expect(r26.data.magicNumber).toBe(64);
    expect(r26.data.binaryOctets).toHaveLength(4);

    const r30 = analyzeCidr('172.16.1.5/30');
    expect(r30.ok).toBe(true);
    if (!r30.ok) return;
    expect(r30.data.networkAddress).toBe('172.16.1.4');
    expect(r30.data.broadcastAddress).toBe('172.16.1.7');
    expect(r30.data.usableHosts).toBe(2);
    expect(r30.data.wildcardMask).toBe('0.0.0.3');
  });

  it('allocates_vlsm_largest_first_without_overlap', () => {
    const res = allocateVlsm('192.168.10.0/24', [
      { name: 'P2P', hosts: 2 },
      { name: 'Staff', hosts: 60 },
      { name: 'IT', hosts: 25 },
    ]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.allocations.map((a) => a.name)).toEqual(['Staff', 'IT', 'P2P']);
    expect(res.allocations[0].cidr).toBe('192.168.10.0/26');
    expect(res.allocations[1].cidr).toBe('192.168.10.64/27');
    expect(res.allocations[2].cidr).toBe('192.168.10.96/30');
    expect(res.remainingAddresses).toBe(256 - 64 - 32 - 4);
  });

  it('rejects_malformed_and_overflow_inputs', () => {
    const badOctet = analyzeCidr('999.1.1.1/24');
    expect(badOctet.ok).toBe(false);
    if (!badOctet.ok) expect(badOctet.error.length).toBeGreaterThan(5);

    const badPrefix = analyzeCidr('10.0.0.1/33');
    expect(badPrefix.ok).toBe(false);

    const overflow = allocateVlsm('10.0.0.0/28', [{ name: 'Big', hosts: 30 }]);
    expect(overflow.ok).toBe(false);
  });

  it('procedural_question_check_works', () => {
    const qEasy = generateVlsmQuestion('easy', 42);
    const qMed = generateVlsmQuestion('medium', 99);
    const qHard = generateVlsmQuestion('hard', 123);
    expect(qEasy.prompt.length).toBeGreaterThan(10);
    expect(qMed.expectedAnswer.length).toBeGreaterThan(0);
    expect(qHard.explanation.length).toBeGreaterThan(10);

    const ok = checkVlsmAnswer(qEasy, `  ${qEasy.expectedAnswer} `);
    expect(ok.correct).toBe(true);
    const wrong = checkVlsmAnswer(qEasy, '0.0.0.0');
    expect(wrong.correct).toBe(false);
    expect(wrong.explanation).toBe(qEasy.explanation);
  });
});
