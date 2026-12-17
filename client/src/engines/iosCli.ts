export type DeviceModel = 'catalyst-2960' | 'catalyst-3560' | 'isr-4321';

export type CliMode =
  | 'user'
  | 'priv'
  | 'config'
  | 'if'
  | 'vlan'
  | 'router'
  | 'line'
  | 'std-nacl'
  | 'ext-nacl'
  | 'rsa-modulus'
  | 'crypto-isakmp'
  | 'crypto-map';

export type CliGoal =
  | { id: string; label: string; type: 'vlan'; vlanId: number; name?: string }
  | {
      id: string;
      label: string;
      type: 'interface_prop';
      interface: string;
      prop: string;
      value: string;
    }
  | { id: string; label: string; type: 'config_prop'; prop: string; value: string }
  | { id: string; label: string; type: 'acl_rule'; aclName: string; contains: string }
  | { id: string; label: string; type: 'vty_prop'; prop: string; value: string }
  | {
      id: string;
      label: string;
      type: 'ospf_prop';
      processId: number;
      prop: string;
      value: string;
    }
  | { id: string; label: string; type: 'nat_rule'; contains: string }
  | { id: string; label: string; type: 'crypto_prop'; prop: string; value: string }
  | { id: string; label: string; type: 'saved' };

export interface CliDrillSpec {
  id: string;
  title: string;
  topic: 'CCNA 1' | 'CCNA 2' | 'CCNA 3';
  difficulty: 'easy' | 'medium' | 'hard';
  deviceModel: DeviceModel;
  hostname: string;
  summary: string;
  ptWarning?: string;
  goals: CliGoal[];
  hints: string[];
  solutionCommands: string[];
}

export interface InterfaceState {
  name: string;
  encapsulation?: string;
  mode?: string;
  accessVlan?: string;
  nativeVlan?: string;
  allowedVlan?: string;
  nonegotiate?: string;
  noSwitchport?: string;
  ipAddress?: string;
  helperAddress?: string;
  channelGroup?: string;
  portfast?: string;
  bpduguard?: string;
  portSecurity?: string;
  portSecurityMax?: string;
  portSecuritySticky?: string;
  portSecurityViolation?: string;
  dhcpSnoopingTrust?: string;
  hsrpIp?: string;
  hsrpPriority?: string;
  hsrpPreempt?: string;
  hsrpTrack?: string;
  ospfAuth?: string;
  ospfMd5?: string;
  natDirection?: string;
  cryptoMap?: string;
  noShutdown?: string;
}

export interface DeviceConfigState {
  hostname: string;
  domainName?: string;
  enableSecret?: string;
  username?: string;
  sshVersion?: string;
  rsaBits?: string;
  noDomainLookup?: string;
  passwordEncryption?: string;
  loggingBuffered?: string;
  ipRouting?: string;
  spanningTreeMode?: string;
  stpPriorities: Record<string, string>;
  dhcpSnooping?: string;
  dhcpSnoopingVlans?: string;
  noDhcpOption82?: string;
  vlans: Record<number, { id: number; name?: string }>;
  interfaces: Record<string, InterfaceState>;
  acls: Record<string, { type: 'standard' | 'extended'; rules: string[] }>;
  vty: Record<string, string>;
  ospf: Record<
    number,
    {
      routerId?: string;
      refBandwidth?: string;
      passiveDefault?: string;
      noPassive: string[];
      networks: string[];
      defaultOriginate?: string;
    }
  >;
  natRules: string[];
  crypto: {
    policyEncryption?: string;
    policyHash?: string;
    policyAuth?: string;
    policyGroup?: string;
    isakmpKey?: string;
    transformSet?: string;
    mapPeer?: string;
    mapTransform?: string;
    mapMatchAcl?: string;
  };
  saved: boolean;
}

export interface CliSessionState {
  mode: CliMode;
  activeInterfaces: string[];
  activeVlan: number | null;
  activeAcl: string | null;
  activeOspf: number | null;
  activeCryptoMap: string | null;
  config: DeviceConfigState;
  history: string[];
}

export interface CliStepResult {
  nextState: CliSessionState;
  outputLines: string[];
  status: 'ok' | 'trap' | 'error' | 'info';
  completedGoals: string[];
  allComplete: boolean;
}

function cloneState(s: CliSessionState): CliSessionState {
  return structuredClone(s);
}

export function normalizeInterfaceName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, '');
  const lower = cleaned.toLowerCase();
  const match = lower.match(/^(gigabitethernet|gi|g|fastethernet|fa|f|port-channel|po|vlan|vl|loopback|lo)(.+)$/);
  if (!match) return cleaned;
  const [, prefix, rest] = match;
  if (prefix === 'gi' || prefix === 'g' || prefix === 'gigabitethernet') return `GigabitEthernet${rest}`;
  if (prefix === 'fa' || prefix === 'f' || prefix === 'fastethernet') return `FastEthernet${rest}`;
  if (prefix === 'po' || prefix === 'port-channel') return `Port-channel${rest}`;
  if (prefix === 'vlan' || prefix === 'vl') return `Vlan${rest}`;
  if (prefix === 'lo' || prefix === 'loopback') return `Loopback${rest}`;
  return cleaned;
}

function expandInterfaceSpec(rawSpec: string): string[] {
  const trimmed = rawSpec.trim();
  const rangeMatch = trimmed.match(/^range\s+([a-zA-Z-]+)\s*(\d+\/)(\d+)\s*-\s*(\d+)$/i);
  if (rangeMatch) {
    const [, prefix, slot, startStr, endStr] = rangeMatch;
    const start = Number(startStr);
    const end = Number(endStr);
    const list: string[] = [];
    for (let i = start; i <= end && i <= start + 24; i += 1) {
      list.push(normalizeInterfaceName(`${prefix}${slot}${i}`));
    }
    return list;
  }
  return [normalizeInterfaceName(trimmed)];
}

function isSwitchModel(model: DeviceModel): boolean {
  return model === 'catalyst-2960' || model === 'catalyst-3560';
}

export function createCliSession(drill: CliDrillSpec): CliSessionState {
  return {
    mode: 'user',
    activeInterfaces: [],
    activeVlan: null,
    activeAcl: null,
    activeOspf: null,
    activeCryptoMap: null,
    config: {
      hostname: drill.hostname,
      stpPriorities: {},
      vlans: {},
      interfaces: {},
      acls: {},
      vty: {},
      ospf: {},
      natRules: [],
      crypto: {},
      saved: false,
    },
    history: [],
  };
}

export function renderPrompt(state: CliSessionState): string {
  const h = state.config.hostname;
  switch (state.mode) {
    case 'user':
      return `${h}>`;
    case 'priv':
      return `${h}#`;
    case 'config':
      return `${h}(config)#`;
    case 'if':
      return `${h}(config-if)#`;
    case 'vlan':
      return `${h}(config-vlan)#`;
    case 'router':
      return `${h}(config-router)#`;
    case 'line':
      return `${h}(config-line)#`;
    case 'std-nacl':
      return `${h}(config-std-nacl)#`;
    case 'ext-nacl':
      return `${h}(config-ext-nacl)#`;
    case 'rsa-modulus':
      return 'How many bits in the modulus [512]:';
    case 'crypto-isakmp':
      return `${h}(config-isakmp)#`;
    case 'crypto-map':
      return `${h}(config-crypto-map)#`;
  }
}

export function renderRunningConfig(state: CliSessionState): string {
  const c = state.config;
  const lines: string[] = ['!', `hostname ${c.hostname}`];
  if (c.noDomainLookup) lines.push('no ip domain-lookup');
  if (c.passwordEncryption) lines.push('service password-encryption');
  if (c.enableSecret) lines.push(`enable secret ${c.enableSecret}`);
  if (c.loggingBuffered) lines.push(`logging buffered ${c.loggingBuffered}`);
  if (c.domainName) lines.push(`ip domain-name ${c.domainName}`);
  if (c.username) lines.push(`username ${c.username}`);
  if (c.sshVersion) lines.push(`ip ssh version ${c.sshVersion}`);
  if (c.ipRouting) lines.push('ip routing');
  if (c.spanningTreeMode) lines.push(`spanning-tree mode ${c.spanningTreeMode}`);
  for (const [vlans, prio] of Object.entries(c.stpPriorities)) {
    lines.push(`spanning-tree vlan ${vlans} priority ${prio}`);
  }
  if (c.dhcpSnooping) lines.push('ip dhcp snooping');
  if (c.dhcpSnoopingVlans) lines.push(`ip dhcp snooping vlan ${c.dhcpSnoopingVlans}`);
  if (c.noDhcpOption82) lines.push('no ip dhcp snooping information option');

  for (const v of Object.values(c.vlans)) {
    lines.push('!', `vlan ${v.id}`);
    if (v.name) lines.push(` name ${v.name}`);
  }

  for (const iface of Object.values(c.interfaces)) {
    lines.push('!', `interface ${iface.name}`);
    if (iface.noSwitchport) lines.push(' no switchport');
    if (iface.encapsulation) lines.push(` switchport trunk encapsulation ${iface.encapsulation}`);
    if (iface.mode) lines.push(` switchport mode ${iface.mode}`);
    if (iface.accessVlan) lines.push(` switchport access vlan ${iface.accessVlan}`);
    if (iface.nativeVlan) lines.push(` switchport trunk native vlan ${iface.nativeVlan}`);
    if (iface.allowedVlan) lines.push(` switchport trunk allowed vlan ${iface.allowedVlan}`);
    if (iface.nonegotiate) lines.push(' switchport nonegotiate');
    if (iface.channelGroup) lines.push(` channel-group ${iface.channelGroup}`);
    if (iface.portfast) lines.push(' spanning-tree portfast');
    if (iface.bpduguard) lines.push(' spanning-tree bpduguard enable');
    if (iface.portSecurity) lines.push(' switchport port-security');
    if (iface.portSecurityMax) lines.push(` switchport port-security maximum ${iface.portSecurityMax}`);
    if (iface.portSecuritySticky) lines.push(' switchport port-security mac-address sticky');
    if (iface.portSecurityViolation) lines.push(` switchport port-security violation ${iface.portSecurityViolation}`);
    if (iface.dhcpSnoopingTrust) lines.push(' ip dhcp snooping trust');
    if (iface.ipAddress) lines.push(` ip address ${iface.ipAddress}`);
    if (iface.helperAddress) lines.push(` ip helper-address ${iface.helperAddress}`);
    if (iface.hsrpIp) lines.push(` standby ${iface.hsrpIp}`);
    if (iface.hsrpPriority) lines.push(` standby ${iface.hsrpPriority}`);
    if (iface.hsrpPreempt) lines.push(` standby ${iface.hsrpPreempt}`);
    if (iface.hsrpTrack) lines.push(` standby ${iface.hsrpTrack}`);
    if (iface.ospfAuth) lines.push(` ip ospf authentication ${iface.ospfAuth}`);
    if (iface.ospfMd5) lines.push(` ip ospf message-digest-key ${iface.ospfMd5}`);
    if (iface.natDirection) lines.push(` ip nat ${iface.natDirection}`);
    if (iface.cryptoMap) lines.push(` crypto map ${iface.cryptoMap}`);
    if (iface.noShutdown) lines.push(' no shutdown');
  }

  for (const [pid, ospf] of Object.entries(c.ospf)) {
    lines.push('!', `router ospf ${pid}`);
    if (ospf.routerId) lines.push(` router-id ${ospf.routerId}`);
    if (ospf.refBandwidth) lines.push(` auto-cost reference-bandwidth ${ospf.refBandwidth}`);
    if (ospf.passiveDefault) lines.push(' passive-interface default');
    for (const np of ospf.noPassive) lines.push(` no passive-interface ${np}`);
    for (const net of ospf.networks) lines.push(` network ${net}`);
    if (ospf.defaultOriginate) lines.push(' default-information originate');
  }

  for (const [name, acl] of Object.entries(c.acls)) {
    lines.push('!', `ip access-list ${acl.type} ${name}`);
    for (const rule of acl.rules) lines.push(` ${rule}`);
  }

  for (const nat of c.natRules) {
    lines.push(`ip nat ${nat}`);
  }

  if (Object.keys(c.vty).length > 0) {
    lines.push('!', 'line vty 0 15');
    if (c.vty.accessClass) lines.push(` access-class ${c.vty.accessClass}`);
    if (c.vty.loginLocal) lines.push(' login local');
    if (c.vty.transportInput) lines.push(` transport input ${c.vty.transportInput}`);
  }

  lines.push('!', 'end');
  return lines.join('\n');
}

export function evaluateGoals(config: DeviceConfigState, goals: CliGoal[]): string[] {
  const passed: string[] = [];

  for (const goal of goals) {
    if (goal.type === 'vlan') {
      const v = config.vlans[goal.vlanId];
      if (v && (!goal.name || (v.name || '').toLowerCase() === goal.name.toLowerCase())) {
        passed.push(goal.id);
      }
    } else if (goal.type === 'interface_prop') {
      const target = normalizeInterfaceName(goal.interface);
      const iface = config.interfaces[target];
      const val = iface ? (iface as unknown as Record<string, string | undefined>)[goal.prop] : undefined;
      if (val && val.toLowerCase() === goal.value.toLowerCase()) {
        passed.push(goal.id);
      }
    } else if (goal.type === 'config_prop') {
      if (goal.prop.startsWith('stpPriority:')) {
        const vlanKey = goal.prop.split(':')[1];
        if (config.stpPriorities[vlanKey] === goal.value) passed.push(goal.id);
      } else {
        const val = (config as unknown as Record<string, unknown>)[goal.prop];
        if (typeof val === 'string' && val.toLowerCase() === goal.value.toLowerCase()) {
          passed.push(goal.id);
        }
      }
    } else if (goal.type === 'acl_rule') {
      const acl = Object.entries(config.acls).find(
        ([k]) => k.toLowerCase() === goal.aclName.toLowerCase()
      )?.[1];
      if (acl && acl.rules.some((r) => r.toLowerCase().includes(goal.contains.toLowerCase()))) {
        passed.push(goal.id);
      }
    } else if (goal.type === 'vty_prop') {
      const val = config.vty[goal.prop];
      if (val && val.toLowerCase() === goal.value.toLowerCase()) {
        passed.push(goal.id);
      }
    } else if (goal.type === 'ospf_prop') {
      const o = config.ospf[goal.processId];
      if (!o) continue;
      if (goal.prop === 'network') {
        if (o.networks.some((n) => n.toLowerCase() === goal.value.toLowerCase())) passed.push(goal.id);
      } else if (goal.prop === 'noPassive') {
        const expectedIf = normalizeInterfaceName(goal.value);
        if (o.noPassive.some((n) => n.toLowerCase() === expectedIf.toLowerCase())) passed.push(goal.id);
      } else {
        const val = (o as unknown as Record<string, unknown>)[goal.prop];
        if (typeof val === 'string' && val.toLowerCase() === goal.value.toLowerCase()) {
          passed.push(goal.id);
        }
      }
    } else if (goal.type === 'nat_rule') {
      if (config.natRules.some((r) => r.toLowerCase().includes(goal.contains.toLowerCase()))) {
        passed.push(goal.id);
      }
    } else if (goal.type === 'crypto_prop') {
      const val = (config.crypto as Record<string, string | undefined>)[goal.prop];
      if (val && val.toLowerCase().includes(goal.value.toLowerCase())) {
        passed.push(goal.id);
      }
    } else if (goal.type === 'saved') {
      if (config.saved) passed.push(goal.id);
    }
  }

  return passed;
}

function ensureInterface(config: DeviceConfigState, name: string): InterfaceState {
  if (!config.interfaces[name]) {
    config.interfaces[name] = { name };
  }
  return config.interfaces[name];
}

function finalize(
  nextState: CliSessionState,
  drill: CliDrillSpec,
  status: CliStepResult['status'],
  outputLines: string[]
): CliStepResult {
  const completedGoals = evaluateGoals(nextState.config, drill.goals);
  return {
    nextState,
    outputLines,
    status,
    completedGoals,
    allComplete: completedGoals.length === drill.goals.length,
  };
}

export function executeCliLine(
  state: CliSessionState,
  rawLine: string,
  drill: CliDrillSpec
): CliStepResult {
  const line = rawLine.trim().replace(/\s+/g, ' ');
  const next = cloneState(state);
  if (!line) {
    return finalize(next, drill, 'info', []);
  }
  next.history.push(line);
  const lower = line.toLowerCase();

  // Interactive 2-step RSA modulus prompt (PT Catalyst 2960/3560)
  if (next.mode === 'rsa-modulus') {
    const bits = Number(line);
    if (!Number.isInteger(bits) || bits < 512 || bits > 4096) {
      return finalize(next, drill, 'error', ['% Masukkan ukuran kunci RSA valid (disarankan 2048).']);
    }
    next.config.rsaBits = String(bits);
    next.mode = 'config';
    return finalize(next, drill, 'ok', [
      `% Generating ${bits} bit RSA keys, keys will be non-exportable...[OK]`,
    ]);
  }

  // Handle `do ...` from any configuration sub-mode
  if (lower.startsWith('do ') && next.mode !== 'user' && next.mode !== 'priv') {
    const sub = lower.slice(3).trim();
    if (sub === 'wr' || sub === 'write' || sub === 'write memory' || sub === 'copy run start' || sub === 'copy running-config startup-config') {
      next.config.saved = true;
      return finalize(next, drill, 'ok', ['Building configuration...', '[OK]']);
    }
    if (sub.startsWith('sh run') || sub.startsWith('show run')) {
      return finalize(next, drill, 'info', renderRunningConfig(next).split('\n'));
    }
    return finalize(next, drill, 'info', [`[do ${sub}] dieksekusi.`]);
  }

  if (lower === 'end') {
    if (next.mode !== 'user') {
      next.mode = 'priv';
      return finalize(next, drill, 'info', ['%SYS-5-CONFIG_I: Configured from console by console']);
    }
  }

  if (lower === 'exit') {
    if (next.mode === 'priv') {
      next.mode = 'user';
    } else if (next.mode === 'config') {
      next.mode = 'priv';
    } else if (next.mode !== 'user') {
      next.mode = 'config';
    }
    return finalize(next, drill, 'info', []);
  }

  // USER EXEC MODE
  if (next.mode === 'user') {
    if (lower === 'en' || lower === 'enable') {
      next.mode = 'priv';
      return finalize(next, drill, 'ok', []);
    }
    return finalize(next, drill, 'error', ['% Masuk ke Privileged EXEC dulu dengan perintah: enable (atau en)']);
  }

  // PRIVILEGED EXEC MODE
  if (next.mode === 'priv') {
    if (lower === 'conf t' || lower === 'configure terminal' || lower === 'config t') {
      next.mode = 'config';
      return finalize(next, drill, 'ok', ['Enter configuration commands, one per line. End with CNTL/Z.']);
    }
    if (lower === 'wr' || lower === 'write' || lower === 'write memory' || lower === 'copy run start' || lower === 'copy running-config startup-config') {
      next.config.saved = true;
      return finalize(next, drill, 'ok', ['Building configuration...', '[OK]']);
    }
    if (lower.startsWith('sh run') || lower.startsWith('show run')) {
      return finalize(next, drill, 'info', renderRunningConfig(next).split('\n'));
    }
    return finalize(next, drill, 'error', ['% Perintah tidak dikenali di mode #. Gunakan "conf t", "wr", atau "show run".']);
  }

  // GLOBAL CONFIG OR SUB-MODES ALLOWING DIRECT JUMP TO VLAN / INTERFACE / ROUTER / ACL / LINE
  const enterSubMode = tryEnterGlobalSubMode(next, line, lower);
  if (enterSubMode) {
    return finalize(next, drill, enterSubMode.status, enterSubMode.outputLines);
  }

  // VLAN SUB-MODE
  if (next.mode === 'vlan' && next.activeVlan !== null) {
    const nameMatch = line.match(/^name\s+(.+)$/i);
    if (nameMatch) {
      next.config.vlans[next.activeVlan] = {
        id: next.activeVlan,
        name: nameMatch[1].trim(),
      };
      return finalize(next, drill, 'ok', []);
    }
  }

  // INTERFACE SUB-MODE
  if (next.mode === 'if' && next.activeInterfaces.length > 0) {
    const res = handleInterfaceCommand(next, line, lower, drill);
    if (res) return finalize(next, drill, res.status, res.outputLines);
  }

  // ROUTER OSPF SUB-MODE
  if (next.mode === 'router' && next.activeOspf !== null) {
    const res = handleOspfCommand(next, line, lower);
    if (res) return finalize(next, drill, res.status, res.outputLines);
  }

  // LINE VTY SUB-MODE
  if (next.mode === 'line') {
    const res = handleLineCommand(next, line, lower);
    if (res) return finalize(next, drill, res.status, res.outputLines);
  }

  // STANDARD / EXTENDED NAMED ACL SUB-MODE
  if ((next.mode === 'std-nacl' || next.mode === 'ext-nacl') && next.activeAcl) {
    const res = handleAclCommand(next, line, lower, drill);
    if (res) return finalize(next, drill, res.status, res.outputLines);
  }

  // CRYPTO ISAKMP POLICY SUB-MODE
  if (next.mode === 'crypto-isakmp') {
    const res = handleIsakmpCommand(next, lower);
    if (res) return finalize(next, drill, res.status, res.outputLines);
  }

  // CRYPTO MAP SUB-MODE
  if (next.mode === 'crypto-map') {
    const res = handleCryptoMapCommand(next, line, lower);
    if (res) return finalize(next, drill, res.status, res.outputLines);
  }

  // GLOBAL CONFIG COMMANDS
  if (next.mode === 'config') {
    const res = handleGlobalCommand(next, line, lower, drill);
    if (res) return finalize(next, drill, res.status, res.outputLines);
  }

  return finalize(next, drill, 'error', [
    `% Invalid input detected at '${line}'. Periksa sintaks atau mode prompt (${renderPrompt(next)}).`,
  ]);
}

function tryEnterGlobalSubMode(
  next: CliSessionState,
  line: string,
  lower: string
): { status: CliStepResult['status']; outputLines: string[] } | null {
  if (next.mode === 'user' || next.mode === 'priv') return null;

  const resetSubContext = () => {
    next.activeInterfaces = [];
    next.activeVlan = null;
    next.activeAcl = null;
    next.activeOspf = null;
    next.activeCryptoMap = null;
  };

  const vlanMatch = lower.match(/^vlan\s+(\d+)$/);
  if (vlanMatch) {
    const id = Number(vlanMatch[1]);
    resetSubContext();
    if (!next.config.vlans[id]) next.config.vlans[id] = { id };
    next.activeVlan = id;
    next.mode = 'vlan';
    return { status: 'ok', outputLines: [] };
  }

  const intMatch = line.match(/^(?:interface|int)\s+(.+)$/i);
  if (intMatch) {
    const expanded = expandInterfaceSpec(intMatch[1]);
    resetSubContext();
    for (const name of expanded) ensureInterface(next.config, name);
    next.activeInterfaces = expanded;
    next.mode = 'if';
    return { status: 'ok', outputLines: [] };
  }

  const ospfMatch = lower.match(/^router\s+ospf\s+(\d+)$/);
  if (ospfMatch) {
    const pid = Number(ospfMatch[1]);
    resetSubContext();
    if (!next.config.ospf[pid]) {
      next.config.ospf[pid] = { noPassive: [], networks: [] };
    }
    next.activeOspf = pid;
    next.mode = 'router';
    return { status: 'ok', outputLines: [] };
  }

  if (/^line\s+vty\s+\d+\s+\d+$/.test(lower)) {
    resetSubContext();
    next.mode = 'line';
    return { status: 'ok', outputLines: [] };
  }

  const aclMatch = line.match(/^ip\s+access-list\s+(standard|extended)\s+(\S+)$/i);
  if (aclMatch) {
    const type = aclMatch[1].toLowerCase() as 'standard' | 'extended';
    const name = aclMatch[2];
    resetSubContext();
    if (!next.config.acls[name]) next.config.acls[name] = { type, rules: [] };
    next.activeAcl = name;
    next.mode = type === 'standard' ? 'std-nacl' : 'ext-nacl';
    return { status: 'ok', outputLines: [] };
  }

  if (/^crypto\s+isakmp\s+policy\s+\d+$/.test(lower)) {
    resetSubContext();
    next.mode = 'crypto-isakmp';
    return { status: 'ok', outputLines: [] };
  }

  const cmapMatch = line.match(/^crypto\s+map\s+(\S+)\s+\d+\s+ipsec-isakmp$/i);
  if (cmapMatch) {
    resetSubContext();
    next.activeCryptoMap = cmapMatch[1];
    next.mode = 'crypto-map';
    return { status: 'ok', outputLines: [] };
  }

  return null;
}

function handleGlobalCommand(
  next: CliSessionState,
  line: string,
  lower: string,
  drill: CliDrillSpec
): { status: CliStepResult['status']; outputLines: string[] } | null {
  const hostMatch = line.match(/^hostname\s+(\S+)$/i);
  if (hostMatch) {
    next.config.hostname = hostMatch[1];
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'no ip domain-lookup' || lower === 'no ip domain lookup') {
    next.config.noDomainLookup = 'true';
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'service password-encryption') {
    next.config.passwordEncryption = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const secretMatch = line.match(/^enable\s+secret\s+(\S+)$/i);
  if (secretMatch) {
    next.config.enableSecret = secretMatch[1];
    return { status: 'ok', outputLines: [] };
  }
  const logBuf = lower.match(/^logging\s+buffered\s+(\d+)$/);
  if (logBuf) {
    next.config.loggingBuffered = logBuf[1];
    return { status: 'ok', outputLines: [] };
  }
  const domMatch = line.match(/^ip\s+domain[- ]name\s+(\S+)$/i);
  if (domMatch) {
    next.config.domainName = domMatch[1];
    return { status: 'ok', outputLines: [] };
  }
  const userMatch = line.match(/^username\s+(.+)$/i);
  if (userMatch) {
    next.config.username = userMatch[1].trim();
    return { status: 'ok', outputLines: [] };
  }
  if (/^crypto\s+key\s+generate\s+rsa$/i.test(lower)) {
    if (!next.config.domainName) {
      return {
        status: 'trap',
        outputLines: ['% Please define a domain-name first (ip domain-name <domain>).'],
      };
    }
    next.mode = 'rsa-modulus';
    return {
      status: 'info',
      outputLines: ['The name for the keys will be: ' + next.config.hostname + '.' + next.config.domainName],
    };
  }
  const rsaOneLine = lower.match(/^crypto\s+key\s+generate\s+rsa\s+modulus\s+(\d+)$/);
  if (rsaOneLine) {
    if (!next.config.domainName) {
      return {
        status: 'trap',
        outputLines: ['% Please define a domain-name first (ip domain-name <domain>).'],
      };
    }
    if (isSwitchModel(drill.deviceModel)) {
      return {
        status: 'trap',
        outputLines: [
          '% Jebakan Packet Tracer 9.0.1: Switch Catalyst 2960/3560 menolak 1 baris "modulus 2048". Ketik "crypto key generate rsa" lalu masukkan "2048" pada baris berikutnya.',
        ],
      };
    }
    next.config.rsaBits = rsaOneLine[1];
    return { status: 'ok', outputLines: [`% Generating ${rsaOneLine[1]} bit RSA keys...[OK]`] };
  }
  const sshVer = lower.match(/^ip\s+ssh\s+version\s+(\d)$/);
  if (sshVer) {
    next.config.sshVersion = sshVer[1];
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'ip routing') {
    next.config.ipRouting = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const stpMode = lower.match(/^spanning-tree\s+mode\s+(rapid-pvst|pvst)$/);
  if (stpMode) {
    next.config.spanningTreeMode = stpMode[1];
    return { status: 'ok', outputLines: [] };
  }
  const stpPrio = lower.match(/^spanning-tree\s+vlan\s+([\d,]+)\s+priority\s+(\d+)$/);
  if (stpPrio) {
    for (const v of stpPrio[1].split(',')) {
      next.config.stpPriorities[v.trim()] = stpPrio[2];
    }
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'ip dhcp snooping') {
    next.config.dhcpSnooping = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const snoopVlan = lower.match(/^ip\s+dhcp\s+snooping\s+vlan\s+([\d,-]+)$/);
  if (snoopVlan) {
    next.config.dhcpSnoopingVlans = snoopVlan[1];
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'no ip dhcp snooping information option') {
    next.config.noDhcpOption82 = 'true';
    return { status: 'ok', outputLines: [] };
  }
  if (lower.startsWith('ip nat ')) {
    next.config.natRules.push(line.slice(7).trim());
    return { status: 'ok', outputLines: [] };
  }
  const isakmpKey = line.match(/^crypto\s+isakmp\s+key\s+(.+)$/i);
  if (isakmpKey) {
    next.config.crypto.isakmpKey = isakmpKey[1].trim();
    return { status: 'ok', outputLines: [] };
  }
  const transformSet = line.match(/^crypto\s+ipsec\s+transform-set\s+(.+)$/i);
  if (transformSet) {
    next.config.crypto.transformSet = transformSet[1].trim();
    return { status: 'ok', outputLines: [] };
  }

  return null;
}

function handleInterfaceCommand(
  next: CliSessionState,
  line: string,
  lower: string,
  drill: CliDrillSpec
): { status: CliStepResult['status']; outputLines: string[] } | null {
  const targets = next.activeInterfaces.map((n) => ensureInterface(next.config, n));
  const norm = lower
    .replace(/^sw\s+/, 'switchport ')
    .replace(/\bmo\b/g, 'mode')
    .replace(/\btr\b/g, 'trunk')
    .replace(/\bacc\b/g, 'access')
    .replace(/\b(?:encap|enc)\b/g, 'encapsulation')
    .replace(/^no (?:shut|sh)$/, 'no shutdown')
    .replace(/^(?:shut|sh)$/, 'shutdown');

  if (norm === 'no switchport') {
    for (const t of targets) t.noSwitchport = 'true';
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'switchport trunk encapsulation dot1q') {
    for (const t of targets) t.encapsulation = 'dot1q';
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'switchport mode trunk') {
    if (drill.deviceModel === 'catalyst-3560') {
      const missingDot1q = targets.some((t) => t.encapsulation !== 'dot1q');
      if (missingDot1q) {
        return {
          status: 'trap',
          outputLines: [
            'Command rejected: An interface whose trunk encapsulation is "Auto" can not be configured to "trunk" mode.',
            'Hint PT Catalyst 3560: ketik "switchport trunk encapsulation dot1q" terlebih dahulu!',
          ],
        };
      }
    }
    for (const t of targets) t.mode = 'trunk';
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'switchport mode access') {
    for (const t of targets) t.mode = 'access';
    return { status: 'ok', outputLines: [] };
  }
  const accVlan = norm.match(/^switchport\s+access\s+vlan\s+(\d+)$/);
  if (accVlan) {
    for (const t of targets) t.accessVlan = accVlan[1];
    return { status: 'ok', outputLines: [] };
  }
  const natVlan = norm.match(/^switchport\s+trunk\s+native\s+vlan\s+(\d+)$/);
  if (natVlan) {
    for (const t of targets) t.nativeVlan = natVlan[1];
    return { status: 'ok', outputLines: [] };
  }
  const allowVlan = norm.match(/^switchport\s+trunk\s+allowed\s+vlan\s+([\d,]+)$/);
  if (allowVlan) {
    for (const t of targets) t.allowedVlan = allowVlan[1];
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'switchport nonegotiate') {
    for (const t of targets) t.nonegotiate = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const chanMatch = norm.match(/^channel-group\s+(\d+\s+mode\s+\S+)$/);
  if (chanMatch) {
    for (const t of targets) t.channelGroup = chanMatch[1];
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'spanning-tree portfast') {
    for (const t of targets) t.portfast = 'true';
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'spanning-tree bpduguard enable') {
    for (const t of targets) t.bpduguard = 'true';
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'switchport port-security') {
    for (const t of targets) t.portSecurity = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const psMax = norm.match(/^switchport\s+port-security\s+maximum\s+(\d+)$/);
  if (psMax) {
    for (const t of targets) t.portSecurityMax = psMax[1];
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'switchport port-security mac-address sticky') {
    for (const t of targets) t.portSecuritySticky = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const psViol = norm.match(/^switchport\s+port-security\s+violation\s+(restrict|shutdown|protect)$/);
  if (psViol) {
    for (const t of targets) t.portSecurityViolation = psViol[1];
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'ip dhcp snooping trust') {
    for (const t of targets) t.dhcpSnoopingTrust = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const ipAddr = norm.match(/^ip\s+address\s+(\d+\.\d+\.\d+\.\d+\s+\d+\.\d+\.\d+\.\d+)$/);
  if (ipAddr) {
    for (const t of targets) t.ipAddress = ipAddr[1];
    return { status: 'ok', outputLines: [] };
  }
  const helper = norm.match(/^ip\s+helper-address\s+(\d+\.\d+\.\d+\.\d+)$/);
  if (helper) {
    for (const t of targets) t.helperAddress = helper[1];
    return { status: 'ok', outputLines: [] };
  }
  const hsrpIp = norm.match(/^standby\s+(\d+\s+ip\s+\d+\.\d+\.\d+\.\d+)$/);
  if (hsrpIp) {
    for (const t of targets) t.hsrpIp = hsrpIp[1];
    return { status: 'ok', outputLines: [] };
  }
  const hsrpPrio = norm.match(/^standby\s+(\d+\s+priority\s+\d+)$/);
  if (hsrpPrio) {
    for (const t of targets) t.hsrpPriority = hsrpPrio[1];
    return { status: 'ok', outputLines: [] };
  }
  const hsrpPreempt = norm.match(/^standby\s+(\d+\s+preempt)$/);
  if (hsrpPreempt) {
    for (const t of targets) t.hsrpPreempt = hsrpPreempt[1];
    return { status: 'ok', outputLines: [] };
  }
  const hsrpTrack = line.match(/^standby\s+(\d+)\s+track\s+(\S+)\s+(\d+)$/i);
  if (hsrpTrack) {
    const val = `${hsrpTrack[1]} track ${normalizeInterfaceName(hsrpTrack[2])} ${hsrpTrack[3]}`;
    for (const t of targets) t.hsrpTrack = val;
    return { status: 'ok', outputLines: [] };
  }
  const ospfAuth = norm.match(/^ip\s+ospf\s+authentication\s+(message-digest)$/);
  if (ospfAuth) {
    for (const t of targets) t.ospfAuth = ospfAuth[1];
    return { status: 'ok', outputLines: [] };
  }
  const ospfMd5 = line.match(/^ip\s+ospf\s+message-digest-key\s+(.+)$/i);
  if (ospfMd5) {
    for (const t of targets) t.ospfMd5 = ospfMd5[1].trim();
    return { status: 'ok', outputLines: [] };
  }
  const natDir = norm.match(/^ip\s+nat\s+(inside|outside)$/);
  if (natDir) {
    for (const t of targets) t.natDirection = natDir[1];
    return { status: 'ok', outputLines: [] };
  }
  const cmapApply = line.match(/^crypto\s+map\s+(\S+)$/i);
  if (cmapApply) {
    for (const t of targets) t.cryptoMap = cmapApply[1];
    return { status: 'ok', outputLines: [] };
  }
  if (norm === 'no shutdown') {
    for (const t of targets) t.noShutdown = 'true';
    return { status: 'ok', outputLines: [] };
  }

  return null;
}

function handleOspfCommand(
  next: CliSessionState,
  line: string,
  lower: string
): { status: CliStepResult['status']; outputLines: string[] } | null {
  const o = next.config.ospf[next.activeOspf!];
  const rid = lower.match(/^router-id\s+(\d+\.\d+\.\d+\.\d+)$/);
  if (rid) {
    o.routerId = rid[1];
    return { status: 'ok', outputLines: [] };
  }
  const ref = lower.match(/^auto-cost\s+reference-bandwidth\s+(\d+)$/);
  if (ref) {
    o.refBandwidth = ref[1];
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'passive-interface default') {
    o.passiveDefault = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const noPass = line.match(/^no\s+passive-interface\s+(\S+)$/i);
  if (noPass) {
    o.noPassive.push(normalizeInterfaceName(noPass[1]));
    return { status: 'ok', outputLines: [] };
  }
  const net = lower.match(/^network\s+(\d+\.\d+\.\d+\.\d+\s+\d+\.\d+\.\d+\.\d+\s+area\s+\d+)$/);
  if (net) {
    o.networks.push(net[1]);
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'default-information originate') {
    o.defaultOriginate = 'true';
    return { status: 'ok', outputLines: [] };
  }
  return null;
}

function handleLineCommand(
  next: CliSessionState,
  line: string,
  lower: string
): { status: CliStepResult['status']; outputLines: string[] } | null {
  const aclClass = line.match(/^access-class\s+(\S+\s+(?:in|out))$/i);
  if (aclClass) {
    next.config.vty.accessClass = aclClass[1];
    return { status: 'ok', outputLines: [] };
  }
  if (lower === 'login local') {
    next.config.vty.loginLocal = 'true';
    return { status: 'ok', outputLines: [] };
  }
  const transport = lower.match(/^transport\s+input\s+(.+)$/);
  if (transport) {
    next.config.vty.transportInput = transport[1];
    return { status: 'ok', outputLines: [] };
  }
  if (/^exec-timeout\s+\d+\s+\d+$/.test(lower)) {
    return { status: 'ok', outputLines: [] };
  }
  return null;
}

function handleAclCommand(
  next: CliSessionState,
  line: string,
  lower: string,
  drill: CliDrillSpec
): { status: CliStepResult['status']; outputLines: string[] } | null {
  if (lower.startsWith('remark ')) {
    return { status: 'ok', outputLines: [] };
  }
  if (lower.startsWith('permit ') || lower.startsWith('deny ')) {
    if (isSwitchModel(drill.deviceModel) && /\blog\b/.test(lower)) {
      return {
        status: 'trap',
        outputLines: [
          '% Jebakan Packet Tracer 9.0.1: Switch Catalyst 2960/3560 menolak keyword "log" pada ACL! Hapus kata "log" di akhir baris.',
        ],
      };
    }
    next.config.acls[next.activeAcl!].rules.push(line);
    return { status: 'ok', outputLines: [] };
  }
  return null;
}

function handleIsakmpCommand(
  next: CliSessionState,
  lower: string
): { status: CliStepResult['status']; outputLines: string[] } | null {
  const enc = lower.match(/^encryption\s+(.+)$/);
  if (enc) {
    next.config.crypto.policyEncryption = enc[1];
    return { status: 'ok', outputLines: [] };
  }
  const hash = lower.match(/^hash\s+(.+)$/);
  if (hash) {
    next.config.crypto.policyHash = hash[1];
    return { status: 'ok', outputLines: [] };
  }
  const auth = lower.match(/^authentication\s+(.+)$/);
  if (auth) {
    next.config.crypto.policyAuth = auth[1];
    return { status: 'ok', outputLines: [] };
  }
  const grp = lower.match(/^group\s+(\d+)$/);
  if (grp) {
    next.config.crypto.policyGroup = grp[1];
    return { status: 'ok', outputLines: [] };
  }
  if (/^lifetime\s+\d+$/.test(lower)) {
    return { status: 'ok', outputLines: [] };
  }
  return null;
}

function handleCryptoMapCommand(
  next: CliSessionState,
  line: string,
  lower: string
): { status: CliStepResult['status']; outputLines: string[] } | null {
  const peer = lower.match(/^set\s+peer\s+(\d+\.\d+\.\d+\.\d+)$/);
  if (peer) {
    next.config.crypto.mapPeer = peer[1];
    return { status: 'ok', outputLines: [] };
  }
  const ts = line.match(/^set\s+transform-set\s+(\S+)$/i);
  if (ts) {
    next.config.crypto.mapTransform = ts[1];
    return { status: 'ok', outputLines: [] };
  }
  const matchAddr = line.match(/^match\s+address\s+(\S+)$/i);
  if (matchAddr) {
    next.config.crypto.mapMatchAcl = matchAddr[1];
    return { status: 'ok', outputLines: [] };
  }
  return null;
}
