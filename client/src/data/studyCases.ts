import type { StudyCaseSpec } from './types';

export const STUDY_CASES: StudyCaseSpec[] = [
  {
    id: 'sc-01',
    code: 'SC-01',
    title: 'Kampus Multi-VLAN, L3 Switching, DHCP Relay & SSH ACL',
    track: 'penyisihan',
    platform: 'Cisco Packet Tracer >= 9.0.1',
    durationTarget: '2 sampai 3 jam',
    difficulty: 'easy',
    scenario:
      'Bangun LAN kampus dari nol dengan 1 Border Router (ISR 4321), 1 L3 Core Switch (Catalyst 3560), 2 Access Switch (Catalyst 2960), dan Server Farm (DHCP/DNS/Web). Pastikan semua VLAN mendapat IP otomatis lewat DHCP Relay, bisa akses Internet via PAT, dan hanya subnet IT yang bisa SSH.',
    topologySummary: [
      { id: 'r-gw', label: 'R-GATEWAY', sublabel: 'ISR 4321 (PAT + Static)', kind: 'router' },
      { id: 'core', label: 'SW-CORE', sublabel: 'Cat 3560 (SVI + Relay)', kind: 'switch-l3' },
      { id: 'acc', label: 'SW-ACC-1/2', sublabel: 'Cat 2960 (VLAN + Trunk)', kind: 'switch-l2' },
      { id: 'srv', label: 'SRV-FARM', sublabel: 'DHCP / DNS / Web', kind: 'server' },
    ],
    tasks: [
      { id: 'sc1-t1', section: 'L1/L2', text: 'Buat VLAN 10 (IT), VLAN 20 (STAFF), VLAN 30 (MHS), VLAN 50 (SERVER), VLAN 999 (NATIVE) di semua switch', points: 20 },
      { id: 'sc1-t2', section: 'L2 Trunk', text: 'Konfigurasi trunk 802.1Q (ingat dot1q di Cat 3560), native VLAN 999, nonegotiate', points: 20 },
      { id: 'sc1-t3', section: 'L3 SVI', text: 'Aktifkan ip routing di Cat 3560, buat SVI gateway + ip helper-address menuju DHCP Server', points: 25 },
      { id: 'sc1-t4', section: 'NAT/PAT', text: 'Pasang static route / default route + PAT Overload di R-GATEWAY agar semua VLAN tembus Internet simulasi', points: 20 },
      { id: 'sc1-t5', section: 'Security', text: 'Aktifkan SSHv2 + VTY ACL khusus VLAN 10 IT (tanpa log di switch PT) + simpan wr', points: 15 },
    ],
    pocChecklist: [
      'Screenshot topologi lengkap dengan label VLAN dan subnet',
      'Bukti ipconfig PC mendapat IP otomatis via DHCP Relay',
      'Bukti show interfaces trunk & show ip route di SW-CORE',
      'Bukti SSH Allow dari PC-IT dan SSH Deny dari PC-MHS',
    ],
    solutionSummary:
      'Kunci utama SC-01 adalah memastikan dot1q aktif pada uplink Cat 3560, ip routing nyala sebelum uji antar-VLAN, serta ip helper-address dipasang pada setiap SVI klien mengarah ke IP Server DHCP.',
    solutionCommands: [
      {
        device: 'SW-CORE (Catalyst 3560)',
        commands: [
          'ip routing',
          'interface GigabitEthernet0/1',
          ' switchport trunk encapsulation dot1q',
          ' switchport mode trunk',
          ' switchport trunk native vlan 999',
          ' switchport nonegotiate',
          'interface Vlan10',
          ' ip address 10.10.10.1 255.255.255.192',
          ' ip helper-address 10.10.50.10',
          ' no shutdown',
        ],
      },
      {
        device: 'R-GATEWAY (ISR 4321)',
        commands: [
          'ip access-list standard ACL-NAT',
          ' permit 10.10.0.0 0.0.255.255',
          'ip nat inside source list ACL-NAT interface GigabitEthernet0/0/0 overload',
          'ip route 10.10.0.0 255.255.0.0 10.10.255.1',
        ],
      },
    ],
    verifyCommands: ['show interfaces trunk', 'show ip interface brief', 'show ip route', 'show ip nat translations'],
    verifySamples: [
      {
        command: 'SW-CORE# show interfaces trunk',
        output: `Port      Mode         Encapsulation  Status        Native vlan\nGi0/1     on           802.1q         trunking      999\n\nPort      Vlans allowed and active in management domain\nGi0/1     10,20,30,50,999`,
      },
    ],
  },
  {
    id: 'sc-02',
    code: 'SC-02',
    title: 'Dual-Core Enterprise HA ala CORE-ARJUNA NETCOMP',
    track: 'penyisihan',
    platform: 'Cisco Packet Tracer >= 9.0.1',
    durationTarget: '4 sampai 5 jam',
    difficulty: 'medium',
    scenario:
      'Simulasi pola khas NETCOMP UGM: R-BORDER-INET (ISR 4331), sepasang Core L3 Switch (CORE-ARJUNA-1 & CORE-ARJUNA-2), dua Access Switch (ACC-OFFICE-1/2), dan SRV-INFRA. Wajib zero Single Point of Failure dengan LACP Po1-Po5, RPVST+ selaras 1:1 dengan HSRP + uplink track, PortSec + DHCP Snooping, OSPF Area 0, PAT, dan strict VTY ACL IT-ENGINEER only.',
    topologySummary: [
      { id: 'rb', label: 'R-BORDER-INET', sublabel: 'ISR 4331 (OSPF + PAT)', kind: 'router' },
      { id: 'c1', label: 'CORE-ARJUNA-1', sublabel: 'Root & Active V10,20,50,99', kind: 'switch-l3' },
      { id: 'c2', label: 'CORE-ARJUNA-2', sublabel: 'Root & Active V30,40', kind: 'switch-l3' },
      { id: 'a1', label: 'ACC-OFFICE-1/2', sublabel: 'LACP + DHCP Snooping', kind: 'switch-l2' },
    ],
    tasks: [
      { id: 'sc2-t1', section: 'Bagian A (20p)', text: 'Buat 7 VLAN (10,20,30,40,50,99,999) + 5 bundle LACP active (Po1-Po5) dengan dot1q & native 999', points: 20 },
      { id: 'sc2-t2', section: 'Bagian B (25p)', text: 'Selaraskan RPVST+ (4096/8192) dengan HSRP Active (prio 110, preempt, track Gi0/1 20) & Standby (prio 100, preempt)', points: 25 },
      { id: 'sc2-t3', section: 'Bagian C (15p)', text: 'Pasang DHCP Relay di kedua Core + PortFast/BPDU Guard/PortSec + DHCP Snooping (no option 82 + trust uplink)', points: 15 },
      { id: 'sc2-t4', section: 'Bagian D (20p)', text: 'Konfigurasi OSPFv2 Area 0 (RID 1.1.1.1/2.2.2.2/3.3.3.3, ref-bw 10000, passive default, default-info originate) + PAT + Syslog/NTP', points: 20 },
      { id: 'sc2-t5', section: 'Bagian E (20p)', text: 'Terapkan SSHv2 + VTY ACL khusus IT-ENGINEER (172.16.10.0/26) di 5 perangkat + uji failover HSRP & PoC', points: 20 },
    ],
    pocChecklist: [
      'Tabel pemetaan STP Root Primary vs HSRP Active per VLAN',
      'Bukti show etherchannel summary (SU/P) pada Po1 sampai Po5',
      'Bukti failover HSRP saat Gi0/1 CORE-ARJUNA-1 di-shutdown (priority turun 110 -> 90, CORE-2 jadi Active)',
      'Bukti SSH Allow dari PC-IT-1 dan SSH Deny dari PC-MKT-1 / PC-BOD-1',
    ],
    solutionSummary:
      'Pastikan kedua Core punya "standby <g> preempt" agar failover dan recovery otomatis berjalan, serta buka OSPF pada Vlan99 antar-Core supaya default route tetap hidup jika salah satu uplink Border putus.',
    solutionCommands: [
      {
        device: 'CORE-ARJUNA-1 (Catalyst 3560)',
        commands: [
          'spanning-tree mode rapid-pvst',
          'spanning-tree vlan 10,20,50,99 priority 4096',
          'spanning-tree vlan 30,40 priority 8192',
          'interface Vlan10',
          ' ip address 172.16.10.2 255.255.255.192',
          ' ip helper-address 172.16.50.10',
          ' standby 10 ip 172.16.10.1',
          ' standby 10 priority 110',
          ' standby 10 preempt',
          ' standby 10 track GigabitEthernet0/1 20',
        ],
      },
      {
        device: 'ACC-OFFICE-1 (Catalyst 2960)',
        commands: [
          'ip dhcp snooping',
          'ip dhcp snooping vlan 10,20,30,40',
          'no ip dhcp snooping information option',
          'interface Port-channel2',
          ' ip dhcp snooping trust',
        ],
      },
    ],
    verifyCommands: ['show etherchannel summary', 'show spanning-tree root', 'show standby brief', 'show ip ospf neighbor', 'show ip dhcp snooping'],
    verifySamples: [
      {
        command: 'CORE-ARJUNA-1# show standby brief',
        output: `Interface   Grp  Pri P State    Active          Standby         Virtual IP\nVl10        10   110 P Active   local           172.16.10.3     172.16.10.1\nVl20        20   110 P Active   local           172.16.20.3     172.16.20.1\nVl30        30   100 P Standby  172.16.30.3     local           172.16.30.1`,
      },
    ],
  },
  {
    id: 'sc-03',
    code: 'SC-03',
    title: 'Multi-Site OSPF, Static NAT DMZ, IPsec VPN & WLC-3504',
    track: 'penyisihan',
    platform: 'Cisco Packet Tracer >= 9.0.1',
    durationTarget: '5 sampai 6 jam',
    difficulty: 'hard',
    scenario:
      'Hubungkan Kantor Pusat (HQ), Kantor Cabang (Branch), dan simulasi ISP. Terapkan Multi-Area OSPFv2 dengan MD5, Static NAT untuk Web Server DMZ, Site-to-Site IPsec VPN Path A (Crypto Map + NAT Exemption + lisensi securityk9), serta Wi-Fi Korporat WPA2-Enterprise (WLC-3504 + LAP-PT + RADIUS) dan Guest PSK.',
    topologySummary: [
      { id: 'hq', label: 'R-HQ-BORDER', sublabel: 'ISR 4331 (securityk9 + NAT)', kind: 'router' },
      { id: 'isp', label: 'R-ISP', sublabel: 'Transit WAN Publik', kind: 'cloud' },
      { id: 'br', label: 'R-BRANCH', sublabel: 'ISR 4321 (IPsec Peer)', kind: 'router' },
      { id: 'wlc', label: 'WLC-3504 + LAP', sublabel: 'WPA2-Enterprise RADIUS', kind: 'wlc' },
    ],
    tasks: [
      { id: 'sc3-t1', section: 'Bootstrap', text: 'Aktifkan license boot level securityk9 + wr + reload pada R-HQ-BORDER dan R-BRANCH', points: 10 },
      { id: 'sc3-t2', section: 'Multi-Area OSPF', text: 'Konfigurasi OSPFv2 Area 0 (Core/Border) & Area 10 (Access) + MD5 auth + default route', points: 25 },
      { id: 'sc3-t3', section: 'NAT & DMZ', text: 'Pasang Static NAT DMZ Web Server + PAT Overload dengan baris 1 deny trafik VPN (NAT Exemption)', points: 20 },
      { id: 'sc3-t4', section: 'IPsec Path A', text: 'Bangun IKEv1 Phase 1 (AES-256/SHA-256/DH14) + Crypto Map + verifikasi QM_IDLE & encaps/decaps > 0', points: 25 },
      { id: 'sc3-t5', section: 'WLC-3504', text: 'Konfigurasi Web GUI WLC-3504 (RADIUS 1812, Dynamic Interfaces, SSID Corp 802.1X & Guest PSK) + join LAP-PT', points: 20 },
    ],
    pocChecklist: [
      'Screenshot show crypto isakmp sa (QM_IDLE) & show crypto ipsec sa (encaps/decaps > 0)',
      'Bukti akses Web Server DMZ via IP Publik Static NAT dari PC Branch/ISP',
      'Screenshot WLC Web GUI menampilkan LAP-PT online & klien Corp terkoneksi WPA2-Enterprise',
      'Bukti Guest Wi-Fi terisolasi dari subnet internal via ACL',
    ],
    solutionSummary:
      'Selalu jalankan bootstrap securityk9 dan reload di menit pertama sebelum mengetik crypto isakmp. Pastikan ACL NAT memiliki baris deny HQ <-> Branch di urutan paling atas sebelum permit PAT.',
    solutionCommands: [
      {
        device: 'R-HQ-BORDER (Bootstrap + IPsec)',
        commands: [
          'license accept end user agreement',
          'license boot level securityk9',
          'do wr',
          'reload',
          'crypto isakmp policy 10',
          ' encryption aes 256',
          ' hash sha256',
          ' authentication pre-share',
          ' group 14',
          'crypto map CMAP-VPN 10 ipsec-isakmp',
          ' set peer 198.51.100.1',
          ' set transform-set TS-VPN',
          ' match address ACL-VPN-HQ-BR',
        ],
      },
    ],
    verifyCommands: ['show license', 'show crypto isakmp sa', 'show crypto ipsec sa', 'show ip nat translations'],
    verifySamples: [
      {
        command: 'R-HQ-BORDER# show crypto isakmp sa',
        output: `dst             src             state          conn-id status\n198.51.100.1    203.0.113.1     QM_IDLE           1001 ACTIVE`,
      },
    ],
  },
  {
    id: 'sc-04',
    code: 'SC-04',
    title: 'Full Dress Rehearsal: Simulasi Penyisihan 9 Jam + PoC PDF',
    track: 'penyisihan',
    platform: 'Cisco Packet Tracer >= 9.0.1',
    durationTarget: '9 jam (08.45 sampai 18.00 WIB)',
    difficulty: 'hard',
    scenario:
      'Gladi bersih penuh menyerupai hari-H Babak Penyisihan 11 Januari 2027. Gabungkan seluruh elemen CCNA 1 sampai 3: Dual-Core HA, OSPFv2 + OSPFv3 dual-stack (ingat sdm prefer di Cat 3560!), Static NAT + PAT + IPsec VPN, WLC-3504 + RADIUS, MQC QoS ISR 4331, PT Network Controller + skrip Python requests, dan export PoC PDF 4 Bab maksimal 17.45 WIB.',
    topologySummary: [
      { id: 'hq4', label: 'HQ Dual-Core HA', sublabel: 'Cat 3560 Dual-Stack + ISR 4331', kind: 'switch-l3' },
      { id: 'br4', label: 'Branch + VPN', sublabel: 'IPsec Crypto Map + QoS', kind: 'router' },
      { id: 'wlc4', label: 'WLC-3504 + DMZ', sublabel: 'RADIUS + Web Server', kind: 'wlc' },
      { id: 'ctrl4', label: 'PT NetController', sublabel: 'Python requests API', kind: 'server' },
    ],
    tasks: [
      { id: 'sc4-t1', section: 'Jam 0-2', text: 'VLSM Master Table + perkabelan rapi + bootstrap securityk9 & sdm prefer dual-ipv4-and-ipv6 + backup _v1.pkt', points: 20 },
      { id: 'sc4-t2', section: 'Jam 2-4', text: 'L2/L3 HA penuh (VLAN, LACP, RPVST+, HSRP+track, PortSec, DHCP Snooping) + backup _v2.pkt', points: 25 },
      { id: 'sc4-t3', section: 'Jam 4-6', text: 'OSPFv2/v3, ACL isolasi + VTY SSH ACL, NAT/PAT + NAT Exemption + IPsec VPN + backup _v3.pkt', points: 25 },
      { id: 'sc4-t4', section: 'Jam 6-7.5', text: 'WLC-3504 Wi-Fi Corp/Guest + ISR 4331 MQC QoS (AF41/CS2/CS1) + PT Network Controller Python audit', points: 15 },
      { id: 'sc4-t5', section: 'Jam 7.5-9', text: 'QA uji positif & negatif lengkap, wr semua node, susun & ekspor PoC PDF 4 Bab sebelum batas 17.45 WIB', points: 15 },
    ],
    pocChecklist: [
      'Bab 1: Topologi bersih, rasionalisasi arsitektur Collapsed-Core/OSPF/QoS, Master Tabel VLSM & HA',
      'Bab 2: Matriks persyaratan soal -> solusi teknis per perangkat',
      'Bab 3: Cuplikan konfigurasi terstruktur per layer (bukan paste mentah tanpa judul)',
      'Bab 4: 10 screenshot wajib (EtherChannel, STP/HSRP failover, DHCP, OSPF, IPsec QM_IDLE, WLC, QoS, SSH Allow & Deny)',
    ],
    solutionSummary:
      'Kunci menembus Top 7 Penyisihan adalah disiplin manajemen waktu 9 jam: backup file .pkt berversi setiap 45 menit, jalankan wr setiap selesai 1 perangkat, dan ambil screenshot PoC sambil berjalan (bukan di jam terakhir).',
    solutionCommands: [
      {
        device: 'ISR 4331 (MQC QoS PT-Safe)',
        commands: [
          'class-map match-any CM-CRIT',
          ' match dscp af41',
          'policy-map PM-WAN-OUT',
          ' class CM-CRIT',
          '  bandwidth percent 40',
          'interface GigabitEthernet0/0/0',
          ' service-policy output PM-WAN-OUT',
        ],
      },
    ],
    verifyCommands: ['show policy-map interface GigabitEthernet0/0/0', 'show ipv6 ospf neighbor', 'show crypto ipsec sa', 'show standby brief'],
    verifySamples: [
      {
        command: 'R-HQ# show policy-map interface GigabitEthernet0/0/0',
        output: `GigabitEthernet0/0/0\n  Service-policy output: PM-WAN-OUT\n    Class-map: CM-CRIT (match-any)\n      Match: dscp af41\n      Queueing: bandwidth 40%`,
      },
    ],
  },
  {
    id: 'sc-05',
    code: 'SC-05',
    title: 'Simulasi Final 225 Menit: PNETLab Cisco IOL 16-Fault Gauntlet',
    track: 'final',
    platform: 'PNETLab (Cisco IOL-L2 / IOL-L3 <= 4 GB VM)',
    durationTarget: '225 menit + 15 menit Presentasi Juri',
    difficulty: 'hard',
    scenario:
      'Persiapan Babak Final luring di Ballroom TILC UGM (31 Jan 2027). Selesaikan 16 kerusakan berlapis pada 8 node Cisco IOL (Ethernet0/x), termasuk fitur real-IOS yang tidak ada di PT (Dynamic ARP Inspection, IPsec Tunnel Profile GRE-over-IPsec, legacy SSH KEX Netmiko), tulis PoC cepat, dan pertahankan di depan juri.',
    topologySummary: [
      { id: 'iol-b', label: 'R-BORDER (IOL-L3)', sublabel: 'Et0/x, GRE+IPsec Profile', kind: 'router' },
      { id: 'iol-c', label: 'CORE-1/2 (IOL-L2)', sublabel: 'DAI + Snooping + HSRP', kind: 'switch-l3' },
      { id: 'iol-a', label: 'ACC-1/2 (IOL-L2)', sublabel: '16 Faults Injected', kind: 'switch-l2' },
      { id: 'auto', label: 'AUTO-CTRL (Linux)', sublabel: 'Python Netmiko Audit', kind: 'server' },
    ],
    tasks: [
      { id: 'sc5-t1', section: 'Menit 0-45', text: 'Triage L1/L2 (port shutdown, LACP mismatch mode on vs active, native VLAN, DAI untrusted uplink)', points: 25 },
      { id: 'sc5-t2', section: 'Menit 45-105', text: 'Triage L3/Routing (HSRP preempt/EOT track, OSPF area/hello/MTU/RID/cost Et0/x 10M, Proxy ARP)', points: 25 },
      { id: 'sc5-t3', section: 'Menit 105-155', text: 'Triage Security/WAN (ACL blocking OSPF, NAT Exemption order, GRE-over-IPsec tunnel protection & MTU 1400/MSS 1360)', points: 25 },
      { id: 'sc5-t4', section: 'Menit 155-225', text: 'Jalankan skrip audit Python Netmiko (legacy SSH KEX), kumpulkan bukti positif/negatif, export PoC PDF offline', points: 25 },
    ],
    pocChecklist: [
      'Tabel tiket fault: Gejala -> Perintah Diagnostik -> Root Cause -> Perbaikan -> Bukti Verifikasi',
      'Bukti ip arp inspection statistics & trust di uplink Core/Access',
      'Bukti GRE-over-IPsec tunnel up/up & ping MTU DF-bit sukses',
      'Output skrip audit Python Netmiko + persiapan 7 menit slide & 8 menit Q&A P-R-V',
    ],
    solutionSummary:
      'Di PNETLab tidak ada Simulation Mode GUI. Andalkan urutan diagnostik L1 -> L7 (show ip int brief -> show int trunk -> show ip arp inspection -> show ip ospf int -> show access-lists -> show crypto ipsec sa) dan ingat interface IOL adalah Ethernet0/x (10 Mbps default).',
    solutionCommands: [
      {
        device: 'Real IOS IOL (DAI + GRE over IPsec Profile)',
        commands: [
          'ip arp inspection vlan 10,20',
          'interface Port-channel1',
          ' ip arp inspection trust',
          'crypto ipsec profile PROF-VPN',
          ' set transform-set TS-TRANSPORT',
          'interface Tunnel0',
          ' ip mtu 1400',
          ' ip tcp adjust-mss 1360',
          ' tunnel protection ipsec profile PROF-VPN',
        ],
      },
    ],
    verifyCommands: ['show ip arp inspection interfaces', 'show ip ospf interface brief', 'show interface Tunnel0', 'show crypto ipsec sa'],
    verifySamples: [
      {
        command: 'CORE-1# show ip arp inspection interfaces',
        output: `Interface        Trust State     Rate (pps)    Burst Interval\n---------------  -----------     ----------    --------------\nPo1              Trusted         None          N/A\nEt0/1            Untrusted       15            1`,
      },
    ],
  },
];
