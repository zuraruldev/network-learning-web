import { describe, it, expect } from 'vitest';
import {
  createCliSession,
  executeCliLine,
  renderPrompt,
  renderRunningConfig,
  type CliDrillSpec,
} from '../iosCli';

const sampleVlanDrill: CliDrillSpec = {
  id: 'test-vlan',
  title: 'VLAN Test',
  topic: 'CCNA 2',
  difficulty: 'easy',
  deviceModel: 'catalyst-3560',
  hostname: 'CORE-1',
  summary: 'Buat VLAN 10 IT dan VLAN 20 CORP lalu simpan konfigurasi.',
  goals: [
    { id: 'v10', label: 'Buat VLAN 10 bernama IT', type: 'vlan', vlanId: 10, name: 'IT' },
    { id: 'v20', label: 'Buat VLAN 20 bernama CORP', type: 'vlan', vlanId: 20, name: 'CORP' },
    { id: 'save', label: 'Simpan konfigurasi (do wr)', type: 'saved' },
  ],
  hints: ['en', 'conf t', 'vlan 10', 'name IT', 'vlan 20', 'name CORP', 'do wr'],
  solutionCommands: ['enable', 'configure terminal', 'vlan 10', 'name IT', 'vlan 20', 'name CORP', 'do wr'],
};

const sampleTrunkDrill: CliDrillSpec = {
  id: 'test-trunk',
  title: 'Trunk Cat3560 Test',
  topic: 'CCNA 2',
  difficulty: 'easy',
  deviceModel: 'catalyst-3560',
  hostname: 'CORE-ARJUNA-1',
  summary: 'Konfigurasi trunk 802.1Q di Gi0/1.',
  goals: [
    {
      id: 'dot1q',
      label: 'Set encapsulasi dot1q di Gi0/1',
      type: 'interface_prop',
      interface: 'GigabitEthernet0/1',
      prop: 'encapsulation',
      value: 'dot1q',
    },
    {
      id: 'trunk',
      label: 'Set switchport mode trunk di Gi0/1',
      type: 'interface_prop',
      interface: 'GigabitEthernet0/1',
      prop: 'mode',
      value: 'trunk',
    },
  ],
  hints: ['en', 'conf t', 'int gi0/1', 'switchport trunk encapsulation dot1q', 'switchport mode trunk'],
  solutionCommands: [
    'enable',
    'configure terminal',
    'interface GigabitEthernet0/1',
    'switchport trunk encapsulation dot1q',
    'switchport mode trunk',
  ],
};

const sampleSwitchSecDrill: CliDrillSpec = {
  id: 'test-sec',
  title: 'Switch RSA & ACL',
  topic: 'CCNA 3',
  difficulty: 'medium',
  deviceModel: 'catalyst-2960',
  hostname: 'SW-ACC',
  summary: 'Generate RSA 2048 dan buat ACL VTY tanpa log.',
  goals: [
    { id: 'rsa', label: 'Generate RSA 2048', type: 'config_prop', prop: 'rsaBits', value: '2048' },
    { id: 'acl', label: 'Buat ACL-VTY permit 10.10.10.0 0.0.0.63', type: 'acl_rule', aclName: 'ACL-VTY', contains: 'permit 10.10.10.0 0.0.0.63' },
  ],
  hints: ['en', 'conf t', 'ip domain-name netcomp.local', 'crypto key generate rsa', '2048', 'ip access-list standard ACL-VTY', 'permit 10.10.10.0 0.0.0.63'],
  solutionCommands: [
    'enable',
    'configure terminal',
    'ip domain-name netcomp.local',
    'crypto key generate rsa',
    '2048',
    'ip access-list standard ACL-VTY',
    'permit 10.10.10.0 0.0.0.63',
  ],
};

describe('Mode-Aware Cisco IOS CLI Engine', () => {
  it('handles_abbreviations_modes_and_order_independence', () => {
    let state = createCliSession(sampleVlanDrill);
    expect(renderPrompt(state)).toBe('CORE-1>');

    const cmds = ['en', 'conf t', 'vlan 20', 'name CORP', 'vlan 10', 'name IT', 'exit', 'do wr'];
    let last;
    for (const cmd of cmds) {
      last = executeCliLine(state, cmd, sampleVlanDrill);
      expect(last.status).not.toBe('error');
      expect(last.status).not.toBe('trap');
      state = last.nextState;
    }
    expect(renderPrompt(state)).toBe('CORE-1(config)#');
    expect(last?.allComplete).toBe(true);
  });

  it('enforces_cat3560_dot1q_trap', () => {
    let state = createCliSession(sampleTrunkDrill);
    state = executeCliLine(state, 'en', sampleTrunkDrill).nextState;
    state = executeCliLine(state, 'conf t', sampleTrunkDrill).nextState;
    state = executeCliLine(state, 'int gi0/1', sampleTrunkDrill).nextState;
    expect(renderPrompt(state)).toBe('CORE-ARJUNA-1(config-if)#');

    const trapRes = executeCliLine(state, 'sw mode tr', sampleTrunkDrill);
    expect(trapRes.status).toBe('trap');
    expect(trapRes.outputLines.join(' ')).toMatch(/dot1q|encapsulation/i);

    const encRes = executeCliLine(trapRes.nextState, 'switchport trunk encapsulation dot1q', sampleTrunkDrill);
    expect(encRes.status).toBe('ok');

    const trunkRes = executeCliLine(encRes.nextState, 'sw mode tr', sampleTrunkDrill);
    expect(trunkRes.status).toBe('ok');
    expect(trunkRes.allComplete).toBe(true);
  });

  it('enforces_two_step_rsa_and_no_log_switch_acl_traps', () => {
    let state = createCliSession(sampleSwitchSecDrill);
    state = executeCliLine(state, 'en', sampleSwitchSecDrill).nextState;
    state = executeCliLine(state, 'conf t', sampleSwitchSecDrill).nextState;
    state = executeCliLine(state, 'ip domain-name netcomp.local', sampleSwitchSecDrill).nextState;

    const rsaPrompt = executeCliLine(state, 'crypto key generate rsa', sampleSwitchSecDrill);
    expect(rsaPrompt.status).toBe('info');
    expect(renderPrompt(rsaPrompt.nextState)).toMatch(/modulus/i);

    const rsaDone = executeCliLine(rsaPrompt.nextState, '2048', sampleSwitchSecDrill);
    expect(rsaDone.status).toBe('ok');
    state = rsaDone.nextState;

    state = executeCliLine(state, 'ip access-list standard ACL-VTY', sampleSwitchSecDrill).nextState;
    expect(renderPrompt(state)).toBe('SW-ACC(config-std-nacl)#');

    const logTrap = executeCliLine(state, 'deny any log', sampleSwitchSecDrill);
    expect(logTrap.status).toBe('trap');
    expect(logTrap.outputLines.join(' ')).toMatch(/log/i);

    const permitOk = executeCliLine(logTrap.nextState, 'permit 10.10.10.0 0.0.0.63', sampleSwitchSecDrill);
    expect(permitOk.status).toBe('ok');
    expect(permitOk.allComplete).toBe(true);
  });

  it('supports_do_show_running_config_and_end', () => {
    let state = createCliSession(sampleVlanDrill);
    state = executeCliLine(state, 'en', sampleVlanDrill).nextState;
    state = executeCliLine(state, 'conf t', sampleVlanDrill).nextState;
    state = executeCliLine(state, 'vlan 10', sampleVlanDrill).nextState;
    state = executeCliLine(state, 'name IT', sampleVlanDrill).nextState;

    const showRes = executeCliLine(state, 'do show running-config', sampleVlanDrill);
    expect(showRes.status).toBe('info');
    const cfg = renderRunningConfig(showRes.nextState);
    expect(cfg).toContain('hostname CORE-1');
    expect(cfg).toContain('vlan 10');
    expect(cfg).toContain('name IT');

    const endRes = executeCliLine(showRes.nextState, 'end', sampleVlanDrill);
    expect(renderPrompt(endRes.nextState)).toBe('CORE-1#');
  });

  it('supports_direct_submode_jumps_spaced_range_and_short_ios_abbreviations', () => {
    let state = createCliSession(sampleTrunkDrill);
    const cmds = [
      'en',
      'conf t',
      'int range fa 0/23 - 24',
      'sw tr enc dot1q',
      'sw mo tr',
      'no sh',
      'int vl 10',
      'ip address 10.10.10.1 255.255.255.192',
      'router ospf 10',
      'router-id 2.2.2.2',
      'line vty 0 15',
      'login local',
      'int gi0/1',
      'sw tr enc dot1q',
      'sw mo tr',
    ];
    let last;
    for (const c of cmds) {
      last = executeCliLine(state, c, sampleTrunkDrill);
      expect(last.status, `Failed on "${c}": ${last.outputLines.join(' ')}`).not.toBe('error');
      expect(last.status, `Trap on "${c}": ${last.outputLines.join(' ')}`).not.toBe('trap');
      state = last.nextState;
    }
    expect(last?.allComplete).toBe(true);
    expect(state.config.interfaces['FastEthernet0/23']?.mode).toBe('trunk');
    expect(state.config.interfaces['FastEthernet0/24']?.noShutdown).toBe('true');
    expect(state.config.interfaces['Vlan10']?.ipAddress).toBe('10.10.10.1 255.255.255.192');
  });
});
