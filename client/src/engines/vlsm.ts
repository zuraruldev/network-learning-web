export interface CidrAnalysis {
  input: string;
  ip: string;
  prefix: number;
  subnetMask: string;
  wildcardMask: string;
  networkAddress: string;
  broadcastAddress: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
  interestingOctet: number;
  magicNumber: number;
  binaryOctets: string[];
  maskBinaryOctets: string[];
}

export interface VlsmRequirement {
  name: string;
  hosts: number;
}

export interface VlsmAllocation {
  name: string;
  requestedHosts: number;
  usableHosts: number;
  prefix: number;
  cidr: string;
  networkAddress: string;
  broadcastAddress: string;
  firstHost: string;
  lastHost: string;
  subnetMask: string;
  wildcardMask: string;
}

export type VlsmQuestionKind =
  | 'cidr-to-mask'
  | 'wildcard'
  | 'usable-hosts'
  | 'network-address'
  | 'broadcast-address'
  | 'vlsm-prefix';

export interface VlsmDrillQuestion {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  kind: VlsmQuestionKind;
  prompt: string;
  placeholder: string;
  expectedAnswer: string;
  explanation: string;
}

export function ipToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return null;
    value = ((value << 8) | octet) >>> 0;
  }
  return value >>> 0;
}

export function intToIp(num: number): string {
  const u = num >>> 0;
  return [
    (u >>> 24) & 255,
    (u >>> 16) & 255,
    (u >>> 8) & 255,
    u & 255,
  ].join('.');
}

export function prefixToMaskInt(prefix: number): number {
  if (prefix <= 0) return 0;
  if (prefix >= 32) return 0xffffffff;
  return (0xffffffff << (32 - prefix)) >>> 0;
}

function toBinaryOctets(num: number): string[] {
  const u = num >>> 0;
  return [
    ((u >>> 24) & 255).toString(2).padStart(8, '0'),
    ((u >>> 16) & 255).toString(2).padStart(8, '0'),
    ((u >>> 8) & 255).toString(2).padStart(8, '0'),
    (u & 255).toString(2).padStart(8, '0'),
  ];
}

export function analyzeCidr(
  cidrInput: string
): { ok: true; data: CidrAnalysis } | { ok: false; error: string } {
  const trimmed = cidrInput.trim();
  const slashIdx = trimmed.indexOf('/');
  if (slashIdx === -1) {
    return { ok: false, error: 'Format harus IP/prefix, contoh: 10.10.10.75/26.' };
  }

  const ipStr = trimmed.slice(0, slashIdx).trim();
  const prefixStr = trimmed.slice(slashIdx + 1).trim();
  if (!/^\d{1,2}$/.test(prefixStr)) {
    return { ok: false, error: 'Prefix CIDR harus berupa angka 1 sampai 30.' };
  }
  const prefix = Number(prefixStr);
  if (prefix < 1 || prefix > 30) {
    return {
      ok: false,
      error: 'Prefix untuk subnetting IPv4 lab harus antara /1 sampai /30.',
    };
  }

  const ipInt = ipToInt(ipStr);
  if (ipInt === null) {
    return {
      ok: false,
      error: 'Alamat IPv4 tidak valid. Setiap oktet harus antara 0 dan 255.',
    };
  }

  const maskInt = prefixToMaskInt(prefix);
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalAddresses = Math.pow(2, 32 - prefix);
  const usableHosts = Math.max(0, totalAddresses - 2);

  const interestingOctet = Math.min(4, Math.floor(prefix / 8) + 1);
  const maskOctets = intToIp(maskInt).split('.').map(Number);
  const interestingMaskVal = maskOctets[interestingOctet - 1] ?? 255;
  const magicNumber = interestingMaskVal === 255 ? 1 : 256 - interestingMaskVal;

  return {
    ok: true,
    data: {
      input: trimmed,
      ip: intToIp(ipInt),
      prefix,
      subnetMask: intToIp(maskInt),
      wildcardMask: intToIp(wildcardInt),
      networkAddress: intToIp(networkInt),
      broadcastAddress: intToIp(broadcastInt),
      firstHost: intToIp((networkInt + 1) >>> 0),
      lastHost: intToIp((broadcastInt - 1) >>> 0),
      totalAddresses,
      usableHosts,
      interestingOctet,
      magicNumber,
      binaryOctets: toBinaryOctets(ipInt),
      maskBinaryOctets: toBinaryOctets(maskInt),
    },
  };
}

export function prefixForHosts(hostsNeeded: number): number {
  const neededTotal = Math.max(2, Math.ceil(hostsNeeded)) + 2;
  let hostBits = 2;
  while (Math.pow(2, hostBits) < neededTotal && hostBits < 30) {
    hostBits += 1;
  }
  return 32 - hostBits;
}

export function allocateVlsm(
  baseCidr: string,
  requirements: VlsmRequirement[]
):
  | { ok: true; allocations: VlsmAllocation[]; remainingAddresses: number }
  | { ok: false; error: string } {
  const base = analyzeCidr(baseCidr);
  if (!base.ok) return base;

  if (!requirements.length) {
    return { ok: false, error: 'Tambahkan minimal 1 departemen untuk alokasi VLSM.' };
  }

  for (const req of requirements) {
    if (!req.name.trim()) {
      return { ok: false, error: 'Nama departemen tidak boleh kosong.' };
    }
    if (!Number.isFinite(req.hosts) || req.hosts < 1) {
      return { ok: false, error: `Jumlah host untuk ${req.name} harus minimal 1.` };
    }
  }

  const sorted = [...requirements].sort((a, b) => b.hosts - a.hosts);
  const baseStart = ipToInt(base.data.networkAddress)!;
  const baseEnd = ipToInt(base.data.broadcastAddress)!;

  let cursor = baseStart;
  const allocations: VlsmAllocation[] = [];

  for (const req of sorted) {
    const prefix = prefixForHosts(req.hosts);
    const blockSize = Math.pow(2, 32 - prefix);

    if (cursor % blockSize !== 0) {
      cursor = Math.ceil(cursor / blockSize) * blockSize;
    }

    const netInt = cursor >>> 0;
    const bcastInt = (netInt + blockSize - 1) >>> 0;

    if (bcastInt > baseEnd || netInt + blockSize - 1 > 0xffffffff) {
      return {
        ok: false,
        error: `Kapasitas blok ${base.data.networkAddress}/${base.data.prefix} tidak cukup untuk ${req.name} (${req.hosts} host).`,
      };
    }

    const maskInt = prefixToMaskInt(prefix);
    const wildcardInt = (~maskInt) >>> 0;

    allocations.push({
      name: req.name.trim(),
      requestedHosts: req.hosts,
      usableHosts: blockSize - 2,
      prefix,
      cidr: `${intToIp(netInt)}/${prefix}`,
      networkAddress: intToIp(netInt),
      broadcastAddress: intToIp(bcastInt),
      firstHost: intToIp((netInt + 1) >>> 0),
      lastHost: intToIp((bcastInt - 1) >>> 0),
      subnetMask: intToIp(maskInt),
      wildcardMask: intToIp(wildcardInt),
    });

    cursor = netInt + blockSize;
  }

  const usedAddresses = allocations.reduce(
    (sum, a) => sum + Math.pow(2, 32 - a.prefix),
    0
  );
  return {
    ok: true,
    allocations,
    remainingAddresses: Math.max(0, base.data.totalAddresses - usedAddresses),
  };
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateVlsmQuestion(
  difficulty: 'easy' | 'medium' | 'hard',
  seed = Date.now()
): VlsmDrillQuestion {
  const rand = mulberry32(seed);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

  const easyPrefixes = [24, 25, 26, 27, 28, 30];
  const medPrefixes = [25, 26, 27, 28, 29, 30];
  const hardPrefixes = [20, 21, 22, 23, 25, 26, 27];

  const o2 = pick([10, 16, 20, 50, 168]);
  const o3 = Math.floor(rand() * 120) + 1;
  const o4 = Math.floor(rand() * 220) + 15;
  const firstOctet = o2 === 168 ? 192 : o2 === 16 ? 172 : 10;

  if (difficulty === 'easy') {
    const prefix = pick(easyPrefixes);
    const analyzed = analyzeCidr(`${firstOctet}.${o2}.${o3}.${o4}/${prefix}`);
    if (!analyzed.ok) throw new Error('Generator CIDR invalid');
    const kind = pick<VlsmQuestionKind>(['cidr-to-mask', 'wildcard', 'usable-hosts']);

    if (kind === 'cidr-to-mask') {
      return {
        id: `vlsm-${seed}`,
        difficulty,
        kind,
        prompt: `Berapa Subnet Mask desimal untuk prefix /${prefix}?`,
        placeholder: 'Contoh: 255.255.255.192',
        expectedAnswer: analyzed.data.subnetMask,
        explanation: `/${prefix} memiliki ${prefix - 24} bit subnet di oktet ke-4, sehingga Subnet Mask = ${analyzed.data.subnetMask} (magic number ${analyzed.data.magicNumber}).`,
      };
    }
    if (kind === 'wildcard') {
      return {
        id: `vlsm-${seed}`,
        difficulty,
        kind,
        prompt: `Berapa Wildcard Mask (untuk OSPF/ACL) dari prefix /${prefix}?`,
        placeholder: 'Contoh: 0.0.0.63',
        expectedAnswer: analyzed.data.wildcardMask,
        explanation: `Wildcard = 255.255.255.255 - ${analyzed.data.subnetMask} = ${analyzed.data.wildcardMask}.`,
      };
    }
    return {
      id: `vlsm-${seed}`,
      difficulty,
      kind,
      prompt: `Berapa jumlah host usable (valid) pada subnet /${prefix}?`,
      placeholder: 'Contoh: 62',
      expectedAnswer: String(analyzed.data.usableHosts),
      explanation: `Host bit = 32 - ${prefix} = ${32 - prefix}. Host usable = 2^${32 - prefix} - 2 = ${analyzed.data.usableHosts}.`,
    };
  }

  if (difficulty === 'medium') {
    const prefix = pick(medPrefixes);
    const cidr = `${firstOctet}.${o2}.${o3}.${o4}/${prefix}`;
    const analyzed = analyzeCidr(cidr);
    if (!analyzed.ok) throw new Error('Generator CIDR invalid');
    const kind = pick<VlsmQuestionKind>(['network-address', 'broadcast-address']);

    if (kind === 'network-address') {
      return {
        id: `vlsm-${seed}`,
        difficulty,
        kind,
        prompt: `Tentukan Network Address untuk IP ${cidr}:`,
        placeholder: 'Contoh: 10.10.10.64',
        expectedAnswer: analyzed.data.networkAddress,
        explanation: `Magic number /${prefix} adalah ${analyzed.data.magicNumber}. Kelipatan ${analyzed.data.magicNumber} terbesar <= ${o4} menghasilkan Network ${analyzed.data.networkAddress}.`,
      };
    }
    return {
      id: `vlsm-${seed}`,
      difficulty,
      kind,
      prompt: `Tentukan Broadcast Address untuk IP ${cidr}:`,
      placeholder: 'Contoh: 10.10.10.127',
      expectedAnswer: analyzed.data.broadcastAddress,
      explanation: `Network = ${analyzed.data.networkAddress}, blok ukuran ${analyzed.data.magicNumber}, maka Broadcast = ${analyzed.data.broadcastAddress} (1 angka sebelum blok berikutnya).`,
    };
  }

  const hardKind = pick<VlsmQuestionKind>(['vlsm-prefix', 'network-address', 'wildcard']);
  if (hardKind === 'vlsm-prefix') {
    const hosts = pick([12, 25, 30, 55, 60, 110, 240, 500]);
    const prefix = prefixForHosts(hosts);
    const blockSize = Math.pow(2, 32 - prefix);
    return {
      id: `vlsm-${seed}`,
      difficulty,
      kind: 'vlsm-prefix',
      prompt: `Divisi membutuhkan ${hosts} host aktif. Berapa prefix VLSM paling efisien? (ketik dengan /)`,
      placeholder: 'Contoh: /26',
      expectedAnswer: `/${prefix}`,
      explanation: `Butuh minimal ${hosts} + 2 = ${hosts + 2} alamat. Blok 2^${32 - prefix} = ${blockSize} cukup (${blockSize - 2} host usable), sehingga prefix paling hemat adalah /${prefix}.`,
    };
  }

  const prefix = pick(hardPrefixes);
  const cidr = `${firstOctet}.${o2}.${o3}.${o4}/${prefix}`;
  const analyzed = analyzeCidr(cidr);
  if (!analyzed.ok) throw new Error('Generator CIDR invalid');

  if (hardKind === 'wildcard') {
    return {
      id: `vlsm-${seed}`,
      difficulty,
      kind: 'wildcard',
      prompt: `Hitung Wildcard Mask untuk prefix /${prefix} (oktet ke-${analyzed.data.interestingOctet}):`,
      placeholder: 'Contoh: 0.0.3.255',
      expectedAnswer: analyzed.data.wildcardMask,
      explanation: `Subnet mask /${prefix} = ${analyzed.data.subnetMask}. Kurangkan dari 255.255.255.255 -> Wildcard = ${analyzed.data.wildcardMask}.`,
    };
  }

  return {
    id: `vlsm-${seed}`,
    difficulty,
    kind: 'network-address',
    prompt: `Tentukan Network Address untuk ${cidr} (perhatikan oktet ke-${analyzed.data.interestingOctet}):`,
    placeholder: 'Contoh: 172.16.16.0',
    expectedAnswer: analyzed.data.networkAddress,
    explanation: `Magic number /${prefix} di oktet ke-${analyzed.data.interestingOctet} adalah ${analyzed.data.magicNumber}. Network Address = ${analyzed.data.networkAddress}.`,
  };
}

export function checkVlsmAnswer(
  question: VlsmDrillQuestion,
  userAnswer: string
): { correct: boolean; expected: string; explanation: string } {
  const cleanUser = userAnswer.trim().toLowerCase();
  const cleanExpected = question.expectedAnswer.trim().toLowerCase();
  const normalizedUser =
    question.kind === 'vlsm-prefix' && cleanUser && !cleanUser.startsWith('/')
      ? `/${cleanUser}`
      : cleanUser;

  return {
    correct: normalizedUser === cleanExpected,
    expected: question.expectedAnswer,
    explanation: question.explanation,
  };
}
