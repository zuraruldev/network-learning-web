import type { CheatSheetBlock, GoldenRule, KamusEntry } from './types';

export const KAMUS_ENTRIES: KamusEntry[] = [
  {
    id: 'hw-isr4331',
    term: 'ISR 4321 / ISR 4331',
    category: 'hardware',
    ptMenu: 'Network Devices -> Routers',
    shortDesc: 'Router Enterprise modern seri IOS-XE di Packet Tracer 9.0.1.',
    analogy: 'Gerbang utama kantor (R-Border, R-HQ, R-Branch) tempat memasang OSPF, NAT/PAT, ACL, MQC QoS, dan IPsec VPN (wajib aktifkan lisensi virtual securityk9).',
    moduleSlug: 'ccna1-ios-cli',
  },
  {
    id: 'hw-cat2960',
    term: 'Catalyst 2960-24TT',
    category: 'hardware',
    ptMenu: 'Network Devices -> Switches',
    shortDesc: 'Switch Layer 2 (L2 Switch) murni untuk menghubungkan PC, Laptop, dan Access Point.',
    analogy: 'Terminal colokan pintar di tiap lantai kantor. Bisa membuat VLAN, Trunk, RPVST+, LACP, Port Security, dan DHCP Snooping, namun tidak bisa routing antar-VLAN.',
    moduleSlug: 'ccna2-vlan-trunk',
  },
  {
    id: 'hw-cat3560',
    term: 'Catalyst 3560-24PS (Multilayer L3 Switch)',
    category: 'hardware',
    ptMenu: 'Network Devices -> Switches',
    shortDesc: 'Switch + Router dalam satu perangkat. Andalan Core Switch pola CORE-ARJUNA.',
    analogy: 'Otak penghubung antar-VLAN kecepatan tinggi (SVI, HSRP, OSPF). Ingat 2 aturan PT: wajib dot1q sebelum trunk, dan wajib sdm prefer + reload jika pakai IPv6.',
    moduleSlug: 'ccna2-stp-hsrp',
  },
  {
    id: 'hw-wlc3504',
    term: 'WLC-3504 (Wireless LAN Controller)',
    category: 'hardware',
    ptMenu: 'Network Devices -> Wireless Devices',
    shortDesc: 'Pengendali pusat seluruh Access Point Wi-Fi kantor.',
    analogy: 'Di Packet Tracer 9.0.1 alat ini tidak memakai CLI: seluruh SSID, WPA2-Enterprise RADIUS, dan Dynamic Interface diatur lewat Browser Web GUI dari PC Admin.',
    moduleSlug: 'ccna2-wireless-wlc',
  },
  {
    id: 'hw-lap',
    term: 'LAP-PT (Lightweight Access Point)',
    category: 'hardware',
    ptMenu: 'Network Devices -> Wireless Devices',
    shortDesc: 'Pemancar sinyal Wi-Fi di plafon yang dikontrol otomatis oleh WLC-3504.',
    analogy: 'Tidak perlu disetting satu per satu. Cukup colok adaptor power DC di tab Physical, dapatkan IP DHCP, dan otomatis gabung ke WLC via CAPWAP.',
    moduleSlug: 'ccna2-wireless-wlc',
  },
  {
    id: 'hw-server',
    term: 'Server-PT & Network Controller',
    category: 'hardware',
    ptMenu: 'End Devices',
    shortDesc: 'Server GUI serbaguna (DHCP, DNS, Web, RADIUS, NTP, Syslog) dan SDN Controller PT.',
    analogy: 'Tinggal klik tab Services untuk menyalakan layanan jaringan tanpa install Linux manual. Network Controller dipakai untuk latihan REST API Python requests.',
    moduleSlug: 'ccna3-automation-pt',
  },
  {
    id: 'kb-straight',
    term: 'Copper Straight-Through',
    category: 'kabel',
    ptMenu: 'Connections -> Garis hitam lurus',
    shortDesc: 'Kabel Ethernet untuk menghubungkan dua perangkat BEDA jenis.',
    analogy: 'Dipakai untuk PC <-> Switch, Server <-> Switch, WLC <-> Switch, dan Switch <-> Router.',
    moduleSlug: 'ccna1-osi-packet',
  },
  {
    id: 'kb-crossover',
    term: 'Copper Cross-Over',
    category: 'kabel',
    ptMenu: 'Connections -> Garis hitam putus-putus',
    shortDesc: 'Kabel Ethernet untuk menghubungkan dua perangkat SEJENIS.',
    analogy: 'Dipakai untuk Switch <-> Switch (misal trunk LACP CORE-1 <-> CORE-2), Router <-> Router, atau PC <-> Router.',
    moduleSlug: 'ccna2-stp-hsrp',
  },
  {
    id: 'kb-console',
    term: 'Kabel Console (Biru Muda)',
    category: 'kabel',
    ptMenu: 'Connections -> Garis melengkung biru',
    shortDesc: 'Kabel konfigurasi lokal dari port RS-232 Laptop ke port Console Router/Switch.',
    analogy: 'Dipakai saat perangkat masih kosong dan belum punya IP/SSH.',
    moduleSlug: 'ccna1-ios-cli',
  },
  {
    id: 'ist-mac-ip',
    term: 'MAC Address vs IP Address',
    category: 'istilah',
    shortDesc: 'Identitas L2 permanen di kartu jaringan (MAC) vs alamat logis L3 lintas jaringan (IP).',
    analogy: 'MAC seperti Nomor KTP tetap dipakai Switch di satu ruangan lokal; IP seperti alamat rumah yang dibaca Router antar kota. Di tiap router, MAC ditulis ulang sementara IP tetap.',
    moduleSlug: 'ccna1-osi-packet',
  },
  {
    id: 'ist-arp',
    term: 'ARP (Address Resolution Protocol)',
    category: 'istilah',
    shortDesc: 'Protokol untuk mencari tahu MAC Address dari sebuah IP di segmen lokal.',
    analogy: 'Seperti berteriak ke seisi ruangan: "Siapa pemilik IP 10.10.10.1? Tolong sebutkan MAC kamu!". Inilah alasan ping pertama sering mencetak ".!!!!".',
    moduleSlug: 'ccna1-osi-packet',
  },
  {
    id: 'ist-vlsm',
    term: 'VLSM & Wildcard Mask',
    category: 'istilah',
    shortDesc: 'Pemotongan blok IP sesuai jumlah host tiap divisi + mask terbalik untuk OSPF/ACL.',
    analogy: 'VLSM membagi gedung jadi kamar besar (100 orang) dan kamar kecil (2 orang) tanpa membuang ruang. Wildcard (0.0.0.63) adalah kebalikan Subnet Mask (255.255.255.192).',
    moduleSlug: 'ccna1-vlsm-ipv6',
  },
  {
    id: 'ist-vlan',
    term: 'VLAN & Trunk 802.1Q',
    category: 'istilah',
    shortDesc: 'Pemisahan broadcast domain secara logis di switch + kabel pengangkut banyak VLAN.',
    analogy: 'VLAN membagi 1 switch fisik jadi beberapa jaringan terpisah. Trunk 802.1Q menempelkan stiker tag VLAN 4-byte agar banyak VLAN lewat 1 kabel antar-switch.',
    moduleSlug: 'ccna2-vlan-trunk',
  },
  {
    id: 'ist-rpvst-hsrp',
    term: 'RPVST+, LACP & HSRP',
    category: 'istilah',
    shortDesc: 'Tiga pilar High Availability Dual-Core (anti-loop, bundling kabel, gateway cadangan).',
    analogy: 'LACP menggabungkan 2 kabel jadi 1 pipa besar; RPVST+ mencegah loop L2 dalam ~1 detik; HSRP memberi 1 IP Gateway virtual yang otomatis pindah jika Core-1 mati.',
    moduleSlug: 'ccna2-stp-hsrp',
  },
  {
    id: 'ist-dhcp-snoop',
    term: 'DHCP Relay & DHCP Snooping',
    category: 'istilah',
    shortDesc: 'Penerus broadcast DHCP lintas VLAN (ip helper-address) + tameng anti DHCP Server palsu.',
    analogy: 'Relay meneruskan permintaan IP dari VLAN klien ke Server pusat; Snooping memastikan hanya port uplink terpercaya yang boleh membalas penawaran IP.',
    moduleSlug: 'ccna2-l2sec-dhcp',
  },
  {
    id: 'ist-ospf',
    term: 'OSPFv2 / OSPFv3',
    category: 'istilah',
    shortDesc: 'Protokol routing dinamis Link-State berbasis cost bandwidth (Area 0 sebagai backbone).',
    analogy: 'Setiap router membuat peta jalan lengkap area-nya lalu menghitung rute tercepat (Dijkstra). Ingat auto-cost reference-bandwidth 10000 di semua router.',
    moduleSlug: 'ccna2-routing-ospf',
  },
  {
    id: 'ist-acl-nat',
    term: 'ACL, PAT Overload & NAT Exemption',
    category: 'istilah',
    shortDesc: 'Penyaring paket top-down, penerjemah IP privat ke publik, dan pengecualian trafik VPN.',
    analogy: 'ACL seperti satpam yang membaca aturan dari atas ke bawah. NAT Exemption mencegah paket VPN ikut diubah IP-nya oleh PAT sebelum dienkripsi IPsec.',
    moduleSlug: 'ccna3-nat-wan',
  },
  {
    id: 'ist-ipsec',
    term: 'IPsec VPN Site-to-Site (Crypto Map)',
    category: 'istilah',
    shortDesc: 'Terowongan terenkripsi AES-256/SHA-256 antar kantor lewat Internet publik.',
    analogy: 'Membungkus surat rahasia HQ <-> Branch dalam brankas terenkripsi (Phase 1 IKEv1 untuk jabat tangan kunci, Phase 2 ESP untuk membungkus data).',
    moduleSlug: 'ccna3-ipsec-pt',
  },
];

export const PT_GOLDEN_RULES: GoldenRule[] = [
  {
    number: 1,
    title: 'Lisensi VPN ISR 4321/4331 Wajib Reload di Menit 1',
    command: 'license accept end user agreement -> license boot level securityk9 -> wr -> reload',
    reason: 'Tanpa lisensi securityk9 dan reload, perintah crypto isakmp / IPsec ditolak oleh ISR 4321/4331 di Packet Tracer.',
  },
  {
    number: 2,
    title: 'Switch Catalyst PT: RSA 2 Baris & ACL Tanpa Keyword log',
    command: 'crypto key generate rsa (Enter) -> 2048 | ACL switch: deny any (tanpa log)',
    reason: 'Catalyst 2960/3560 di PT menolak "modulus 2048" 1 baris dan menolak keyword "log" pada baris ACL.',
  },
  {
    number: 3,
    title: 'Dual-Stack IPv6 pada Catalyst 3560 Wajib SDM Prefer',
    command: 'sdm prefer dual-ipv4-and-ipv6 default -> wr -> reload',
    reason: 'Tanpa mengubah profil TCAM SDM dan reload, Catalyst 3560 menolak perintah ipv6 unicast-routing.',
  },
  {
    number: 4,
    title: 'DHCP Snooping + DHCP Relay Wajib Matikan Option 82',
    command: 'no ip dhcp snooping information option + ip dhcp snooping trust (uplink)',
    reason: 'Default Option 82 membuat paket dengan giaddr 0.0.0.0 ditolak DHCP Relay sehingga klien hanya dapat APIPA 169.254.x.x.',
  },
  {
    number: 5,
    title: 'Filter Verifikasi PT: Pakai | begin & | include (Bukan | section)',
    command: 'show run | begin line vty | show ip int brief | show interfaces trunk',
    reason: 'Packet Tracer menolak pipe "| section", dan WLC-3504 selalu diverifikasi via Web GUI https://<IP-WLC>.',
  },
];

export const CLI_CHEATSHEET_BLOCKS: CheatSheetBlock[] = [
  {
    id: 'cs-hardening',
    title: 'Baseline Hardening & SSHv2 (Switch PT)',
    deviceScope: 'Catalyst 2960 / 3560',
    commands: `enable
configure terminal
hostname CORE-1
no ip domain-lookup
service password-encryption
enable secret Netcomp2027!
logging buffered 16384
ip domain-name netcomp.local
username netops privilege 15 secret NetOps2027!
crypto key generate rsa
2048
ip ssh version 2
ip access-list standard ACL-VTY-ITOPS
 permit 172.16.10.0 0.0.0.63
 deny any
exit
line vty 0 15
 access-class ACL-VTY-ITOPS in
 login local
 transport input ssh
exit
do wr`,
  },
  {
    id: 'cs-ha-dualcore',
    title: 'Dual-Core HA: RPVST+, LACP, SVI & HSRP',
    deviceScope: 'Catalyst 3560 (CORE-ARJUNA)',
    commands: `ip routing
spanning-tree mode rapid-pvst
spanning-tree vlan 10,20,50,99 priority 4096
spanning-tree vlan 30,40 priority 8192

interface range FastEthernet0/23 - 24
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,30,40,50,99,999
 switchport nonegotiate
 channel-group 1 mode active
 no shutdown

interface Vlan10
 ip address 172.16.10.2 255.255.255.192
 ip helper-address 172.16.50.10
 standby 10 ip 172.16.10.1
 standby 10 priority 110
 standby 10 preempt
 standby 10 track GigabitEthernet0/1 20
 no shutdown`,
  },
  {
    id: 'cs-l2sec',
    title: 'Layer 2 Security PT-Safe (PortSec + DHCP Snooping)',
    deviceScope: 'Catalyst 2960 (Access Switch)',
    commands: `ip dhcp snooping
ip dhcp snooping vlan 10,20,30,40
no ip dhcp snooping information option

interface Port-channel2
 ip dhcp snooping trust

interface FastEthernet0/1
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown`,
  },
  {
    id: 'cs-ospf',
    title: 'OSPFv2 Area 0 + MD5 Auth & Default Route',
    deviceScope: 'ISR 4321 / 4331 & Core L3',
    commands: `interface GigabitEthernet0/0/1
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 NETCOMP-KEY

router ospf 10
 router-id 1.1.1.1
 auto-cost reference-bandwidth 10000
 passive-interface default
 no passive-interface GigabitEthernet0/0/1
 network 10.50.255.0 0.0.0.3 area 0
 default-information originate`,
  },
  {
    id: 'cs-nat-ipsec',
    title: 'NAT Exemption, PAT Overload & IPsec Crypto Map',
    deviceScope: 'ISR 4321 / 4331 (securityk9)',
    commands: `ip access-list extended ACL-NAT-HQ
 deny ip 10.50.0.0 0.0.255.255 10.60.70.0 0.0.0.255
 permit ip 10.50.0.0 0.0.255.255 any
exit
ip nat inside source static 10.50.200.10 203.0.113.10
ip nat inside source list ACL-NAT-HQ interface GigabitEthernet0/0/0 overload

crypto isakmp policy 10
 encryption aes 256
 hash sha256
 authentication pre-share
 group 14
exit
crypto isakmp key NETCOMP-VPN address 198.51.100.1
crypto ipsec transform-set TS-VPN esp-aes 256 esp-sha-hmac
ip access-list extended ACL-VPN
 permit ip 10.50.0.0 0.0.255.255 10.60.70.0 0.0.0.255
exit
crypto map CMAP-VPN 10 ipsec-isakmp
 set peer 198.51.100.1
 set transform-set TS-VPN
 match address ACL-VPN
exit
interface GigabitEthernet0/0/0
 ip nat outside
 crypto map CMAP-VPN`,
  },
];
