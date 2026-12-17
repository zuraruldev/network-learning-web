import type { QuizChallenge } from './types';

export const QUIZ_CHALLENGES: QuizChallenge[] = [
  {
    id: 'quiz-osi-packet-flow',
    title: '01. OSI, TCP/IP & Hukum Emas MAC vs IP',
    mode: 'quiz',
    topic: 'CCNA 1',
    difficulty: 'easy',
    summary: 'Uji pemahaman enkapsulasi, perubahan header di router, ARP saat ping pertama, dan perbedaan TCP vs UDP.',
    questions: [
      {
        id: 'q1-1',
        prompt: 'Saat paket berjalan dari PC-IT (10.10.10.10) menuju SRV-WEB (10.20.20.100) melewati 2 router tanpa NAT, field mana yang berubah di setiap router?',
        options: [
          'Source IP dan Destination IP',
          'Source MAC, Destination MAC, dan nilai TTL berkurang 1',
          'Destination Port TCP dan Source IP',
          'Tidak ada header yang berubah karena switch dan router identik',
        ],
        correctIndex: 1,
        explanation: 'Router melepas frame L2 lama dan memasang MAC hop berikutnya sambil mengurangi TTL sebesar 1. Alamat IP asal dan tujuan tetap utuh end-to-end jika tidak ada NAT.',
      },
      {
        id: 'q1-2',
        prompt: 'Mengapa ping pertama ke host di subnet baru pada Packet Tracer sering menghasilkan ".!!!!" (1 timeout lalu 4 sukses)?',
        options: [
          'Kabel Cross-Over salah colok',
          'Router sedang menunggu resolusi ARP Request dan ARP Reply untuk menemukan MAC tujuan',
          'ACL memblokir paket pertama secara acak',
          'OSPF belum selesai konvergensi',
        ],
        correctIndex: 1,
        explanation: 'Paket ICMP pertama habis waktu saat perangkat mencari alamat MAC lewat ARP. Setelah masuk ARP cache, paket ke-2 sampai ke-5 langsung berhasil.',
      },
      {
        id: 'q1-3',
        prompt: 'Manakah pasangan protokol dan port yang memakai UDP dan sering muncul di NETCOMP?',
        options: [
          'SSH (22) dan HTTPS (443)',
          'DHCP (67/68), DNS (53), NTP (123), dan CAPWAP WLC (5246/5247)',
          'BGP (179) dan HTTP (80)',
          'Telnet (23) dan FTP (21)',
        ],
        correctIndex: 1,
        explanation: 'DHCP, DNS query, NTP, Syslog (514), IKE (500/4500), dan CAPWAP semuanya berjalan di atas UDP.',
      },
    ],
  },
  {
    id: 'quiz-vlsm-wildcard',
    title: '02. VLSM, Wildcard Mask & IPv6 Dasar',
    mode: 'quiz',
    topic: 'CCNA 1',
    difficulty: 'easy',
    summary: 'Cek cepat urutan alokasi VLSM, wildcard mask untuk OSPF/ACL, dan alamat Link-Local IPv6.',
    questions: [
      {
        id: 'q2-1',
        prompt: 'Saat membagi 10.10.0.0/22 untuk 4 divisi (100 host, 50 host, 10 host, dan 2 link P2P), urutan alokasi VLSM yang benar adalah:',
        options: [
          'Dari jumlah host terkecil ke terbesar agar /30 di depan',
          'Dari jumlah host terbesar ke terkecil (100 -> 50 -> 10 -> 2) agar blok sejajar batas biner tanpa overlap',
          'Berdasarkan nomor VLAN dari kecil ke besar',
          'Acak selama total alamat tidak melebihi 1024',
        ],
        correctIndex: 1,
        explanation: 'Mengalokasikan blok terbesar terlebih dahulu menjamin setiap subnet mulai di kelipatan blok binernya sehingga bebas tumpang tindih (overlap).',
      },
      {
        id: 'q2-2',
        prompt: 'Berapa wildcard mask yang tepat untuk subnet IT-ENGINEER 172.16.10.0/26 saat menulis ACL VTY?',
        options: ['0.0.0.255', '0.0.0.63', '0.0.0.31', '0.0.0.127'],
        correctIndex: 1,
        explanation: 'Mask /26 adalah 255.255.255.192. Wildcard = 255 - 192 = 63, sehingga ditulis 0.0.0.63.',
      },
      {
        id: 'q2-3',
        prompt: 'Prefix khusus untuk alamat IPv6 Link-Local yang wajib ada di setiap interface IPv6 adalah:',
        options: ['2001:db8::/32', 'fe80::/10', 'fc00::/7', 'ff00::/8'],
        correctIndex: 1,
        explanation: 'fe80::/10 adalah IPv6 Link-Local yang dipakai untuk komunikasi satu segmen, default gateway SLAAC, dan next-hop OSPFv3.',
      },
    ],
  },
  {
    id: 'fault-catalyst-trunk',
    title: '03. Fault Hunt: Trunk Putus & Native VLAN Mismatch',
    mode: 'fault-hunt',
    topic: 'CCNA 2',
    difficulty: 'easy',
    summary: 'Temukan akar masalah mengapa VLAN 10 dan VLAN 20 gagal menyeberang antara CORE-1 dan ACC-1.',
    questions: [
      {
        id: 'fh3-1',
        prompt: 'Perhatikan konfigurasi kedua sisi trunk berikut. Apa penyebab PC di VLAN 20 tidak bisa ping ke gateway di CORE-1?',
        configSnippet: `! CORE-1 (Catalyst 3560)
interface GigabitEthernet0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99

! ACC-1 (Catalyst 2960)
interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk native vlan 1
 switchport trunk allowed vlan 10,20,99`,
        options: [
          'Kabel harus diganti menjadi Console',
          'Ada 2 fault sekaligus: VLAN 20 tidak masuk allowed vlan di CORE-1, dan Native VLAN mismatch (999 vs 1)',
          'ACC-1 lupa mengetik switchport trunk encapsulation dot1q',
          'Switch 2960 tidak mendukung VLAN 20',
        ],
        correctIndex: 1,
        explanation: 'CORE-1 hanya mengizinkan VLAN 10,99 (VLAN 20 terbuang) dan Native VLAN berbeda antara 999 dan 1. Catatan: Catalyst 2960 memang tidak memakai perintah dot1q.',
      },
      {
        id: 'fh3-2',
        prompt: 'Perintah verifikasi PT-safe paling cepat untuk mengecek VLAN mana saja yang benar-benar diizinkan melewati trunk adalah:',
        options: ['show interfaces trunk', 'show ip route', 'show version', 'show running-config | section trunk'],
        correctIndex: 0,
        explanation: 'show interfaces trunk langsung menampilkan Mode, Encapsulation, Native VLAN, dan Vlans allowed & active. Ingat: PT menolak "| section".',
      },
    ],
  },
  {
    id: 'fault-hsrp-trombone',
    title: '04. Fault Hunt: HSRP Tidak Failover & Trombone Path',
    mode: 'fault-hunt',
    topic: 'CCNA 2',
    difficulty: 'medium',
    summary: 'Analisis konfigurasi Dual-Core CORE-ARJUNA ketika uplink CORE-1 ke Border Router diputus.',
    questions: [
      {
        id: 'fh4-1',
        prompt: 'Uplink Gi0/1 milik CORE-ARJUNA-1 dicabut, tetapi CORE-ARJUNA-2 tetap bertahan di status Standby sehingga PC kehilangan akses Internet. Apa bug di konfigurasi berikut?',
        configSnippet: `! CORE-ARJUNA-1
interface Vlan10
 ip address 172.16.10.2 255.255.255.192
 standby 10 ip 172.16.10.1
 standby 10 priority 110
 standby 10 track GigabitEthernet0/1 20

! CORE-ARJUNA-2
interface Vlan10
 ip address 172.16.10.3 255.255.255.192
 standby 10 ip 172.16.10.1
 standby 10 priority 100`,
        options: [
          'VIP HSRP tidak boleh berakhiran .1',
          'Kedua Core lupa menyalakan "standby 10 preempt", sehingga CORE-2 tidak pernah merebut peran Active meski priority CORE-1 turun ke 90',
          'Priority 110 terlalu besar untuk Catalyst 3560',
          'Decrement 20 harusnya 5 saja',
        ],
        correctIndex: 1,
        explanation: 'Tanpa "standby 10 preempt" di CORE-2, router Standby tidak akan mengambil alih status Active walau priority CORE-1 turun dari 110 ke 90 (< 100).',
      },
      {
        id: 'fh4-2',
        prompt: 'Mengapa STP Root Primary untuk VLAN 10 harus diletakkan di Core yang sama dengan HSRP Active VLAN 10?',
        options: [
          'Agar nama switch tampil lebih rapi di PoC',
          'Mencegah L2 trombone path (frame naik ke Core-2 lalu memutar lewat trunk inter-core ke Core-1)',
          'Karena HSRP hanya bisa berjalan di Root Bridge',
          'Supaya DHCP Server tidak kehabisan IP',
        ],
        correctIndex: 1,
        explanation: 'Menyelaraskan STP Root Primary (4096) dengan HSRP Active (priority 110) memastikan frame klien langsung mengalir lewat jalur terpendek ke gateway aktif.',
      },
    ],
  },
  {
    id: 'fault-dhcp-snooping-relay',
    title: '05. Fault Hunt: Klien Gagal Dapat IP Setelah DHCP Snooping Aktif',
    mode: 'fault-hunt',
    topic: 'CCNA 2',
    difficulty: 'medium',
    summary: 'Bug paling sering di NETCOMP: DHCP Server & Relay sudah benar, tetapi PC terus mendapat alamat APIPA 169.254.x.x.',
    questions: [
      {
        id: 'fh5-1',
        prompt: 'Setelah DHCP Snooping dinyalakan di ACC-OFFICE-1, semua PC VLAN 10 gagal mendapat IP dari SRV-INFRA (lewat DHCP Relay di CORE-1). Apa 2 baris yang hilang?',
        configSnippet: `! ACC-OFFICE-1 (Catalyst 2960)
ip dhcp snooping
ip dhcp snooping vlan 10,20
!
interface Port-channel2
 switchport mode trunk
!
interface FastEthernet0/1
 switchport mode access
 switchport access vlan 10`,
        options: [
          'Hilang "no ip dhcp snooping information option" secara global dan hilang "ip dhcp snooping trust" pada Port-channel2',
          'Hilang "ip dhcp snooping trust" pada FastEthernet0/1 (port PC)',
          'Hilang "ip routing" di Catalyst 2960',
          'Harus mematikan VLAN 10 terlebih dahulu',
        ],
        correctIndex: 0,
        explanation: 'Port uplink menuju DHCP Relay/Server wajib diberi "ip dhcp snooping trust", dan "no ip dhcp snooping information option" wajib ditambahkan agar Option 82 tidak membuat DHCP Relay membuang paket.',
      },
      {
        id: 'fh5-2',
        prompt: 'Pada port akses PC di switch, mengapa PortFast selalu dipasangkan dengan BPDU Guard?',
        options: [
          'Agar kecepatan port naik dari 100M ke 1G',
          'PortFast mempercepat port ke Forwarding agar DHCP tidak timeout, dan BPDU Guard langsung memutus port (err-disable) jika ada switch liar dicolokkan',
          'BPDU Guard menggantikan fungsi VLAN',
          'Supaya PC bisa menjadi Root Bridge',
        ],
        correctIndex: 1,
        explanation: 'PortFast mencegah delay 30 detik STP pada port klien, sementara BPDU Guard melindungi dari loop L2 jika seseorang mencolok switch tidak sah ke port akses.',
      },
    ],
  },
  {
    id: 'fault-ospf-adjacency',
    title: '06. Fault Hunt: OSPF Neighbor Tidak Pernah Mencapai FULL',
    mode: 'fault-hunt',
    topic: 'CCNA 2',
    difficulty: 'medium',
    summary: 'Inspeksi konfigurasi OSPFv2 antara R-BORDER dan CORE-1 yang gagal bertukar rute.',
    questions: [
      {
        id: 'fh6-1',
        prompt: 'R-BORDER dan CORE-1 bisa saling ping di 172.16.255.0/30, namun "show ip ospf neighbor" kosong. Temukan penyebab pastinya:',
        configSnippet: `! R-BORDER (Gi0/0/0: 172.16.255.2/30)
router ospf 10
 router-id 1.1.1.1
 passive-interface default
 no passive-interface GigabitEthernet0/0/0
 network 172.16.255.0 0.0.0.3 area 0

! CORE-1 (Gi0/1: 172.16.255.1/30)
router ospf 10
 router-id 1.1.1.1
 passive-interface default
 network 172.16.255.0 0.0.0.3 area 0`,
        options: [
          'Process ID OSPF harus berbeda antara dua router',
          'Ada 2 bug di CORE-1: Router-ID kembar (1.1.1.1) dan lupa "no passive-interface GigabitEthernet0/1"',
          'Wildcard 0.0.0.3 salah untuk /30',
          'OSPF tidak mendukung link /30',
        ],
        correctIndex: 1,
        explanation: 'Router-ID wajib unik di seluruh domain OSPF, dan karena "passive-interface default" aktif, Gi0/1 pada CORE-1 tidak mengirim Hello sebelum diberi "no passive-interface GigabitEthernet0/1".',
      },
      {
        id: 'fh6-2',
        prompt: 'Mengapa kita wajib mengetik "auto-cost reference-bandwidth 10000" di SEMUA router OSPF?',
        options: [
          'Karena default 100 Mbps membuat link 100M, 1G, dan 10G sama-sama berbiaya cost 1 sehingga OSPF salah memilih jalur',
          'Untuk menaikkan kecepatan kabel fisik',
          'Supaya OSPF berubah menjadi RIP',
          'Hanya wajib di router yang terhubung ke Internet',
        ],
        correctIndex: 0,
        explanation: 'Dengan reference bandwidth 10000 Mbps (10G), link 10G punya cost 1, 1G cost 10, dan 100M cost 100, sehingga jalur Gigabit selalu diprioritaskan atas FastEthernet.',
      },
    ],
  },
  {
    id: 'quiz-wireless-wlc',
    title: '07. Wireless WLC-3504, CAPWAP & RADIUS di PT 9.0.1',
    mode: 'quiz',
    topic: 'CCNA 2',
    difficulty: 'medium',
    summary: 'Pahami workflow Web GUI WLC-3504, join LAP-PT, Native VLAN manajemen, dan WPA2-Enterprise.',
    questions: [
      {
        id: 'q7-1',
        prompt: 'Di Packet Tracer 9.0.1, mengapa LAP-PT sering tetap mati atau tidak pernah muncul di tab Wireless -> Access Points pada WLC-3504?',
        options: [
          'Belum diketik "ip routing" di LAP-PT',
          'Adaptor power DC fisik belum dicolokkan ke LAP-PT, atau port switch WLC belum menyamakan Native VLAN dengan VLAN Management WLC',
          'WLC-3504 harus dikonfigurasi lewat tab CLI terlebih dahulu',
          'WPA2-PSK tidak didukung oleh LAP-PT',
        ],
        correctIndex: 1,
        explanation: 'LAP-PT di Packet Tracer harus dicolok adaptor power di tab Physical, mendapat IP dari DHCP, dan port trunk switch ke WLC-3504 harus memakai Native VLAN yang sama dengan Management Interface WLC.',
      },
      {
        id: 'q7-2',
        prompt: 'Port UDP berapakah yang dipakai terowongan CAPWAP Control & Data antara LAP-PT dan WLC-3504?',
        options: ['UDP 67 dan 68', 'UDP 5246 dan 5247', 'TCP 80 dan 443', 'UDP 500 dan 4500'],
        correctIndex: 1,
        explanation: 'CAPWAP menggunakan UDP 5246 (Control, terenkripsi DTLS) dan UDP 5247 (Data).',
      },
    ],
  },
  {
    id: 'fault-acl-order-pt',
    title: '08. Fault Hunt: ACL Memblokir OSPF & Error Log Switch PT',
    mode: 'fault-hunt',
    topic: 'CCNA 3',
    difficulty: 'medium',
    summary: 'Kenali jebakan implicit deny ACL terhadap routing OSPF serta sintaks ACL khusus Switch Catalyst PT.',
    questions: [
      {
        id: 'fh8-1',
        prompt: 'Setelah memasang Extended ACL berikut secara inbound di Gi0/0/1 (link OSPF), adjacency OSPF langsung putus (DEAD timer expired). Mengapa?',
        configSnippet: `ip access-list extended ACL-FILTER-LAN
 deny ip 10.50.30.0 0.0.0.255 10.50.50.0 0.0.0.15
 permit tcp 10.50.10.0 0.0.0.63 any eq 22
 permit icmp any any`,
        options: [
          'Urutan permit icmp harus di paling atas',
          'Implicit "deny ip any any" di akhir ACL membuang paket OSPF Hello (protokol 89) dan trafik normal lain yang tidak diizinkan',
          'Extended ACL tidak boleh dipasang inbound',
          'Port SSH bukan 22',
        ],
        correctIndex: 1,
        explanation: 'Setiap ACL memiliki implicit deny di akhir. Tanpa baris "permit ospf any any" (atau permit ip any any di akhir setelah rule deny spesifik), multicast OSPF 224.0.0.5 ikut dibuang.',
      },
      {
        id: 'fh8-2',
        prompt: 'Saat mengetik "deny any log" di Catalyst 3560 Packet Tracer 9.0.1, CLI menolak perintah tersebut. Apa solusinya?',
        options: [
          'Ganti ke "deny any" tanpa keyword log (log hanya didukung pada Router ISR di PT)',
          'Reload switch dua kali',
          'Ubah ke Extended ACL lalu tetap pakai log',
          'Matikan SSH terlebih dahulu',
        ],
        correctIndex: 0,
        explanation: 'Aturan Emas PT 9.0.1: Switch Catalyst 2960/3560 menolak keyword "log" di ACL, sedangkan Router ISR 4321/4331 mendukung "log" untuk bukti PoC.',
      },
    ],
  },
  {
    id: 'fault-nat-vpn-conflict',
    title: '09. Fault Hunt: IPsec VPN Gagal Enkapsulasi Gara-Gara PAT',
    mode: 'fault-hunt',
    topic: 'CCNA 3',
    difficulty: 'hard',
    summary: 'Bug klasik multi-site NETCOMP: Internet jalan lewat PAT, namun tunnel VPN HQ ke Branch tidak pernah naik (0 encaps).',
    questions: [
      {
        id: 'fh9-1',
        prompt: 'Internet dari HQ (10.50.0.0/16) lancar, namun ping ke Branch (10.60.70.10) terkena PAT sehingga tidak pernah masuk Crypto Map IPsec. Apa kesalahan di ACL-NAT-HQ?',
        configSnippet: `ip access-list extended ACL-NAT-HQ
 permit ip 10.50.0.0 0.0.255.255 any
 deny ip 10.50.0.0 0.0.255.255 10.60.70.0 0.0.0.255
!
ip nat inside source list ACL-NAT-HQ interface GigabitEthernet0/0/0 overload`,
        options: [
          'Baris "permit ip ... any" berada di atas sehingga langsung cocok duluan; baris "deny" NAT Exemption wajib berada di baris PALING ATAS',
          'Interface outside harus pakai ip nat inside',
          'PAT tidak bisa berdampingan dengan IPsec',
          'Wildcard 0.0.0.255 harus diganti 255.255.255.0',
        ],
        correctIndex: 0,
        explanation: 'ACL dievaluasi top-down (first match wins). Karena permit any ada di baris 1, trafik ke Branch langsung di-NAT sebelum sempat dikecualikan untuk Crypto Map.',
      },
      {
        id: 'fh9-2',
        prompt: 'Perintah verifikasi utama untuk membuktikan tunnel IPsec Site-to-Site aktif dan benar-benar mengenkripsi paket adalah:',
        options: [
          'show crypto isakmp sa (status QM_IDLE) dan show crypto ipsec sa (#pkts encaps/decaps > 0)',
          'show vlan brief',
          'show mac address-table',
          'show spanning-tree summary',
        ],
        correctIndex: 0,
        explanation: 'QM_IDLE membuktikan Phase 1 IKEv1 berhasil, dan counter #pkts encaps & #pkts decaps > 0 membuktikan paket sungguhan telah melewati terowongan ESP.',
      },
    ],
  },
  {
    id: 'quiz-qos-enterprise',
    title: '10. QoS MQC (ISR 4331) & Desain Collapsed-Core untuk PoC',
    mode: 'quiz',
    topic: 'CCNA 3',
    difficulty: 'medium',
    summary: 'Pahami 3 blok MQC (class-map, policy-map, service-policy) dan argumen desain untuk Bab 1 PoC PDF.',
    questions: [
      {
        id: 'q10-1',
        prompt: 'Urutan 3 blok Modular QoS CLI (MQC) pada Router ISR 4331 adalah:',
        options: [
          'service-policy -> class-map -> policy-map',
          'class-map (klasifikasi trafik) -> policy-map (aksi marking/bandwidth) -> service-policy (pasang di interface)',
          'policy-map -> access-list -> reload',
          'ip nat -> class-map -> standby',
        ],
        correctIndex: 1,
        explanation: 'MQC selalu dimulai dari mengenali trafik (class-map), menentukan perlakuan DSCP/bandwidth (policy-map), lalu memasangnya pada interface (service-policy input/output).',
      },
      {
        id: 'q10-2',
        prompt: 'Mengapa arsitektur Collapsed Dual-Core (seperti CORE-ARJUNA-1/2 + Access Switches) ideal untuk kampus menengah dibanding 3-Tier penuh?',
        options: [
          'Mengurangi jumlah perangkat & latency hop sambil tetap mempertahankan redundansi tanpa Single Point of Failure',
          'Karena Packet Tracer hanya bisa memuat 2 switch',
          'Supaya tidak perlu memakai VLAN',
          'Karena tidak memerlukan routing L3',
        ],
        correctIndex: 0,
        explanation: 'Collapsed-Core menggabungkan fungsi Distribution dan Core pada sepasang L3 Switch (Catalyst 3560), hemat biaya dan latency namun tetap full HA dengan RPVST+/LACP/HSRP.',
      },
    ],
  },
  {
    id: 'quiz-pt-automation',
    title: '11. Automasi Jaringan PT Network Controller & REST API',
    mode: 'quiz',
    topic: 'CCNA 3',
    difficulty: 'easy',
    summary: 'Dasar JSON, HTTP method (GET/POST/PUT), dan integrasi Python requests dengan Packet Tracer Network Controller.',
    questions: [
      {
        id: 'q11-1',
        prompt: 'HTTP method mana yang digunakan skrip Python requests saat hanya ingin MENGAMBIL daftar perangkat jaringan dari REST API Network Controller?',
        options: ['DELETE', 'GET', 'PATCH', 'HEAD'],
        correctIndex: 1,
        explanation: 'GET dipakai untuk membaca resource (read-only), POST untuk membuat baru, PUT/PATCH untuk mengubah, dan DELETE untuk menghapus.',
      },
      {
        id: 'q11-2',
        prompt: 'Status kode HTTP 200 dan 401 saat memanggil API Network Controller masing-masing berarti:',
        options: [
          '200 = Berhasil (OK), 401 = Tidak terautentikasi (token/kredensial salah atau hilang)',
          '200 = Server error, 401 = Berhasil',
          '200 = Redirect, 401 = File tidak ditemukan',
          '200 = Timeout, 401 = Port tertutup',
        ],
        correctIndex: 0,
        explanation: '200 OK menandakan request sukses; 401 Unauthorized menandakan token/Basic Auth belum valid.',
      },
    ],
  },
  {
    id: 'fault-ipv6-cat3560',
    title: '12. Fault Hunt: OSPFv3 IPv6 Gagal di Catalyst 3560 & PoC Rules',
    mode: 'fault-hunt',
    topic: 'CCNA 3',
    difficulty: 'hard',
    summary: 'Jebakan spesifik Catalyst 3560 untuk dual-stack IPv6 serta aturan wajib Bab 4 PoC NETCOMP.',
    questions: [
      {
        id: 'fh12-1',
        prompt: 'Saat mengetik "ipv6 unicast-routing" di Catalyst 3560 Packet Tracer 9.0.1, perintah tidak dikenal. Apa langkah bootstrap yang terlewat?',
        configSnippet: `CORE-1(config)# ipv6 unicast-routing
                  ^
% Invalid input detected at '^' marker.`,
        options: [
          'Jalankan "sdm prefer dual-ipv4-and-ipv6 default", lalu "wr", lalu "reload" switch terlebih dahulu',
          'Ganti ke Catalyst 2960',
          'Hapus semua IPv4 dari interface',
          'Aktifkan "ip dhcp snooping" dulu',
        ],
        correctIndex: 0,
        explanation: 'Catalyst 3560 default-nya tidak mengalokasikan tabel TCAM untuk IPv6. Wajib jalankan sdm prefer dual-ipv4-and-ipv6 default -> wr -> reload.',
      },
      {
        id: 'fh12-2',
        prompt: 'Untuk mendapatkan nilai maksimal pada Bab 4 PoC PDF NETCOMP untuk kebijakan VTY SSH ACL, bukti screenshot apa yang WAJIB disertakan?',
        options: [
          'Hanya screenshot ping berhasil dari PC-IT',
          'Bukti POSITIF (PC-IT berhasil login SSH) DAN bukti NEGATIF (PC divisi lain ditolak + counter hit deny pada show access-lists)',
          'Hanya screenshot topologi tanpa teks',
          'Salinan mentah seluruh running-config tanpa penjelasan',
        ],
        correctIndex: 1,
        explanation: 'Juri NETCOMP UGM selalu menilai bukti positif dan negatif sebagai validasi nyata bahwa kebijakan keamanan berjalan sesuai spesifikasi.',
      },
    ],
  },
];
