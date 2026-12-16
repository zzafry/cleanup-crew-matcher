(function (CCM) {
  'use strict';
  CCM.COPY.ms = {
  skip: 'Langkau ke kandungan utama',
  splash: {
    skip: 'Langkau intro', replay: 'Main semula pembuka',
    foot: 'Pasukan Z++, UIAM · AWS CendekiAwan 2026',
    headlineHtml: 'Selepas <span class="hl">banjir</span>, siapa ke mana?'
  },
  tabs: { landing: 'Utama', dashboard: 'Papan pemuka', jobs: 'Kad kerja', approval: 'Kelulusan pasukan' },
  themeDark: 'Gelap', themeLight: 'Cerah', tryDemo: 'Cuba demo', roleCoordinator: 'Penyelaras',
  col: { date: 'Tarikh', operation: 'Operasi', houses: 'Rumah', status: 'Status', action: 'Tindakan' },
  navGroups: { main: 'Utama', workspace: 'Ruang kerja', system: 'Sistem' },
  nav: { dashboard: 'Papan pemuka', operations: 'Operasi', newOp: 'Operasi baharu', rosters: 'Senarai', rules: 'Peraturan', sop: 'SOP keselamatan', settings: 'Tetapan' },
  steps: ['1. Maklumat', '2. Nilai', '3. Pelan pasukan', '4. Lulus & taklimat', '5. Tanya'],
  stepHint2: 'Semak dapatan bagi setiap rumah, terutamanya bahaya, sebelum membina pelan pasukan.',
  landing: {
    heroHtml: 'Tugaskan sukarelawan tepat ke setiap rumah <span class="hl">rosak akibat banjir</span>.',
    leadHtml: 'Tukarkan gambar rumah, senarai sukarelawan dan peraturan keselamatan kepada pasukan disemak dan taklimat WhatsApp.',
    watchDemo: 'Tonton demo 27 saat',
    seePlan: 'Lihat pelan pasukan',
    demoHeading: 'Lihat demo 27 saat',
    demoLead: 'Daripada gambar banjir dan peraturan keselamatan kepada pasukan disemak kod dan taklimat WhatsApp.',
    playBtn: 'Mainkan panduan',
    videoCaption: 'Panduan menggunakan data kampung contoh.',
    pause: 'Jeda', play: 'Main',
    slides: [
      { id: 'R2', title: 'Kampung Labohan Dagang — Sisa halaman & air bertakung', desc: 'Keluarga dengan anak kecil. Sisa pukal basah memerlukan van atau lori 1 tan sebelum sukarelawan masuk.', credit: 'Gambar: Ceball1923, Wikimedia Commons, CC BY-SA 4.0' },
      { id: 'R1', title: 'Kg Contoh Seberang — Pembersihan lumpur dan selut', desc: 'Pasangan warga emas diutamakan mengikut Peraturan 10. PPE lengkap wajib dalam air banjir dan lumpur (SOP 6.2).', credit: 'Gambar: Abdul Hanif Arromy, Wikimedia Commons, CC BY-SA 4.0' },
      { id: 'B3', title: 'Taman Contoh Permai — Papan suis dapur basah', desc: 'Air bertakung berhampiran pendawaian terdedah. Sukarelawan menunggu juruelektrik berlesen (SOP 3.1).', credit: 'Gambar demo ilustrasi · web/public/demo/ai/B3.jpg' },
      { id: 'R3', title: 'Kg Contoh Air — Kerosakan titi kayu dan bumbung', desc: 'Papan laluan longgar di atas air. Ditahan secara automatik untuk pemeriksaan JKR atau Bomba (SOP 4.2).', credit: 'Gambar: Ab Rahman, Wikimedia Commons, CC BY-SA 3.0' }
    ],
    stats: [
      { v: '97%', l: 'semakan keselamatan lulus (73 daripada 75)' },
      { v: '< 1 min', l: 'daripada gambar kepada pelan pasukan' },
      { v: '10', l: 'rumah bagi setiap operasi' },
      { v: '0', l: 'pasukan dihantar tanpa kelulusan' }
    ],
    previewHeading: '4 rumah dinilai, setiap bahaya dipetik SOP',
    openAllJobs: 'Buka semua kad kerja',
    cases: [
      { id: 'R1', title: 'Kg Contoh Seberang', desc: 'Pasangan warga emas · lumpur & selut; PPE mengikut SOP 6.2.', status: 'Sedia', kind: 'ok' },
      { id: 'B3', title: 'Taman Contoh Permai', desc: 'Papan suis dapur basah · serahan juruelektrik berlesen (SOP 3.1).', status: 'Diserahkan', kind: 'handoff' },
      { id: 'R2', title: 'Kg Contoh Baru', desc: 'Keluarga anak kecil · sisa pukal perlu van/lori; semakan umur W15.', status: 'Belum sedia', kind: 'bad' },
      { id: 'R3', title: 'Kg Contoh Air', desc: 'Papan titi longgar & atap rosak · rujuk JKR / Bomba (SOP 4.2).', status: 'Disekat', kind: 'bad' }
    ],
    problemTitle: 'Sehari selepas banjir',
    problemLead: 'Seorang penyelaras, ramai sukarelawan, rumah yang rosak. Hari ini semuanya melalui WhatsApp, hamparan dan ingatan.',
    problems: [
      { t: 'Lambat secara manual', d: 'Berjam-jam menyemak umur, sijil dan pengangkutan.' },
      { t: 'Kesilapan tidak selamat', d: 'Remaja 17 tahun atau sijil tamat tempoh terlepas.' },
      { t: 'Golongan rentan menunggu', d: 'Bayi dan warga emas tercicir dalam senarai.' }
    ],
    howTitle: 'Cara ia berfungsi',
    how: [
      { t: '1. Masukkan maklumat', d: 'Gambar rumah, senarai sukarelawan dan peraturan keselamatan anda.' },
      { t: '2. Semak setiap rumah', d: 'Kerja yang perlu dibuat, alatan dan bahaya yang tidak boleh disentuh.' },
      { t: '3. Sukarelawan dipadankan', d: 'Siapa ke mana, dengan setiap peraturan disemak oleh kod.' },
      { t: '4. Anda luluskan & hantar', d: 'Luluskan setiap kumpulan; mesej WhatsApp ditulis untuk anda.' },
      { t: '5. Ubah bila-bila masa', d: 'Seseorang tidak dapat hadir? Rancang semula dengan satu ayat.' }
    ],
    featuresTitle: 'Semua yang penyelaras perlukan pada hari itu',
    features: [
      { t: 'Memetik SOP keselamatan', d: 'Setiap bahaya memetik peraturan anda perkataan demi perkataan.' },
      { t: 'Rancang semula satu ayat', d: '“W02 tidak hadir.” Peraturan disemak semula oleh kod.' },
      { t: 'Apa jua senarai, walau kertas', d: 'Excel, PDF atau gambar senarai.' },
      { t: 'Nombor peribadi sulit', d: 'Nombor telefon dan IC diasingkan sebelum pemprosesan.' },
      { t: 'Tanpa isyarat', d: 'Pelan terakhir dibuka di luar talian.' },
      { t: 'Cetak atau PDF', d: 'Satu halaman untuk setiap ketua pasukan.' },
      { t: 'Kamera telefon', d: 'Ambil gambar rumah; gambar iPhone boleh.' }
    ],
    trustTitle: 'Dibina untuk dipercayai',
    trust: [
      'Peraturan wajib disemak oleh kod: pasukan yang melanggarnya tidak akan sedia.',
      'Setiap keputusan menunjukkan peraturannya.',
      'Ia tidak pernah menyatakan rumah selamat; kerja berisiko diserahkan kepada pihak yang layak.',
      'Data demo kekal dalam pelayar anda. Gambar hanya dengan izin.'
    ],
    awsTitle: 'Dibina di AWS',
    awsLead: 'Tanpa pelayan di AWS Malaysia: hampir percuma ketika tidak digunakan, berkembang semasa banjir. Gambar yang dimuat naik dipadam automatik selepas 30 hari.',
    disclaimerTitle: 'Penafian',
    disclaimer: 'Cleanup Crew Matcher mencadangkan kad kerja dan krew berdasarkan gambar, catatan dan peraturan yang anda masukkan. Ia tidak dapat menilai keselamatan daripada gambar dan tidak menggantikan pemeriksaan tapak oleh ketua pasukan atau nasihat pihak yang layak dan pihak berkuasa. Penyelaras meluluskan setiap krew. Dalam kecemasan, hubungi 999 dan ikut arahan Bilik Gerakan Bencana Daerah.',
    footer: 'Pasukan Z++, UIAM · AWS CendekiAwan 2026 · GovTech & Impak Sosial',
    credits: 'Kredit gambar'
  },
  dash: {
    greeting: 'Selamat pagi, Pasukan Sukarelawan Kg Contoh',
    meta: 'Dikemas kini 16 Dis 2026, 11:42 MYT · 3 operasi dalam organisasi anda',
    audit: 'Log audit', newOp: 'Operasi baharu', latest: 'Operasi terkini', latestStatus: 'Pelan pasukan sedia',
    latestMeta: 'Operasi terkini · Kali terakhir diubah 18 minit lalu oleh anda · 4 rumah · 2 daripada 4 pasukan sedia · {n} diluluskan',
    continueTeamPlan: 'Sambung · Pelan pasukan', reviewJobs: 'Semak kad kerja',
    upcoming: 'Pembersihan akan datang', monthChip: 'Dis 2026', weekDays: ['R','K','J','S','A','I','S'],
    tilesOps: 'operasi', tilesHouses: 'rumah dirancang', tilesApproved: 'pasukan diluluskan',
    allOpsTitle: 'Semua operasi', open: 'Buka',
    tasks: [
      { label: '1. Maklumat (4 rumah, 18 sukarelawan, 10 peraturan, SOP)', status: 'Selesai', kind: 'ok', go: null },
      { label: '2. Nilai rumah & bahaya', status: 'Selesai', kind: 'ok', go: 'jobs' },
      { label: '3. Semak & luluskan pasukan', status: 'Sedang berjalan', kind: 'warn', go: 'approval' },
      { label: '4. Hantar taklimat WhatsApp', status: 'Sedia untuk pasukan diluluskan', kind: 'muted', go: 'approval' },
      { label: '5. Tanya bagaimana-jika / rancang semula', status: 'Pilihan', kind: 'muted', go: 'approval' }
    ],
    upcomingRows: [
      { date: '20 Dis', name: 'Kg Contoh Baru · Pembersihan hari Ahad', status: 'Pelan pasukan sedia', kind: 'warn', go: 'approval' },
      { date: '22 Dis', name: 'Kg Contoh Seberang · Susulan', status: 'Dinilai', kind: 'handoff', go: 'jobs' }
    ],
    ops: [
      { date: '20 Dis 2026', name: 'Kg Contoh Baru · Pembersihan hari Ahad', houses: '4', status: 'Pelan pasukan sedia', kind: 'warn', go: 'approval' },
      { date: '22 Dis 2026', name: 'Kg Contoh Seberang · Susulan', houses: '3', status: 'Dinilai', kind: 'handoff', go: 'jobs' },
      { date: '13 Dis 2026', name: 'Taman Contoh Permai · Fasa 1', houses: '4', status: 'Taklimat ditulis', kind: 'ok', go: 'approval' }
    ]
  },
  jobs: {
    heading: 'Kg Contoh Baru · Pembersihan hari Ahad',
    sub: 'Ahad, 20 Dis 2026 · 08:00–12:00 · 4 daripada 4 rumah dinilai · SOP Keselamatan Contoh Relief (13 seksyen) aktif',
    footerHint: 'Setiap bahaya memetik SOP anda perkataan demi perkataan. Semak sebelum membina pasukan.',
    handOff: 'Serahkan kepada:', sopVerified: 'Disemak perkataan demi perkataan dengan SOP anda',
    tasks: 'Tugasan', tools: 'Peralatan', crewSize: 'Anggaran', bulky: 'Sisa pukal',
    details: 'Tunjuk catatan gambar & sebab keutamaan', seen: 'Dilihat dalam gambar', fromNotes: 'Daripada catatan', why: 'Sebab keutamaan',
    noBlocker: 'Tiada bahaya struktur atau elektrik dilihat dalam gambar. Ini tidak bermakna rumah selamat. Ketua pasukan menyemak semasa tiba.',
    cards: [
      {
        id: 'R1', area: 'Kg Contoh Seberang · 400 m', residents: 'Pasangan warga emas', priority: 'Keutamaan tinggi', prioKind: 'bad',
        credit: 'Gambar: Abdul Hanif Arromy, Wikimedia Commons, CC BY-SA 4.0',
        hazardKind: 'handoff', hazardTitle: 'Kesihatan (mungkin): pakai PPE lengkap dalam air banjir dan lumpur',
        hazardHandOff: 'Ahli pertolongan cemas pantau luka; but getah, sarung tangan tebal dan pelitup muka wajib.',
        sopId: 'SOP 6.2', sopTitle: 'Air banjir dan lumpur',
        sopQuote: 'Floodwater and mud can carry leptospirosis. Cover cuts with waterproof plasters, and see a doctor if you get a fever within two weeks.',
        noBlockerNote: true,
        tasks: ['Bersihkan selut dan lumpur banjir di halaman hadapan dan laluan masuk.', 'Cuci lantai ruang tamu dan perabot kayu yang boleh diselamatkan.', 'Bungkus sisa basah dan susun di luar jauh dari jalan.'],
        tools: 'But getah, sarung tangan tebal, pelitup muka, penyodok, penyapu, penolak air, beg sampah, peti pertolongan cemas',
        estimate: '4 sukarelawan · 3.5 jam', bulky: 'Tidak',
        seen: 'Rumah batu dan kayu setingkat dengan kesan lumpur di dinding hadapan.',
        fromNotes: 'Pasangan warga emas; struktur diperiksa jurutera daerah: tiada kerosakan.',
        why: 'Keutamaan Peraturan 10: penghuni warga emas; lumpur menghalang laluan masuk.'
      },
      {
        id: 'B3', area: 'Taman Contoh Permai · 3 km', residents: 'Pasangan dan anak remaja', priority: 'Keutamaan tinggi', prioKind: 'bad',
        credit: 'Gambar demo ilustrasi · web/public/demo/ai/B3.jpg',
        hazardKind: 'handoff', hazardTitle: 'Elektrik (dilaporkan): jangan sentuh soket, pendawaian atau papan suis, atau hidupkan elektrik',
        hazardHandOff: 'Juruelektrik berlesen (lesen sah diperlukan sebelum sukarelawan masuk dapur).',
        sopId: 'SOP 3.1 / 3.2', sopTitle: 'Kuasa elektrik dan peralatan · Serahan elektrik',
        sopQuote: 'Do not switch on the main switch or touch the switchboard, sockets or any flooded appliance. Treat every wire as live until a licensed electrician has checked it.',
        noBlockerNote: false,
        tasks: ['Tunggu di luar dapur sehingga juruelektrik berlesen mematikan dan memeriksa papan suis.', 'Bersihkan air berlumpur selepas bekalan elektrik disahkan diputuskan.', 'Lap meja; jangan pasangkan palam peralatan yang ditenggelami air.'],
        tools: 'But getah, sarung tangan tebal, pelitup muka, penolak air, baldi, mop (penguji untuk juruelektrik sahaja)',
        estimate: '4 sukarelawan + juruelektrik berlesen · 3 jam', bulky: 'Tidak',
        seen: 'Air banjir bertakung di lantai dapur; kotak suis dinding dan wayar terdedah.',
        fromNotes: 'Rumah teres setingkat; papan suis terkena air dan penghuni mahu elektrik dihidupkan hari ini.',
        why: 'Risiko renjatan elektrik aktif; serahan wajib kepada juruelektrik berlesen.'
      },
      {
        id: 'R2', area: 'Kg Contoh Baru · 250 m', residents: 'Keluarga dengan kanak-kanak kecil', priority: 'Keutamaan tinggi', prioKind: 'bad',
        credit: 'Gambar: Ceball1923, Wikimedia Commons, CC BY-SA 4.0',
        hazardKind: 'handoff', hazardTitle: 'Kesihatan (dilaporkan): air banjir bertakung dan serpihan tajam di halaman',
        hazardHandOff: 'PPE lengkap wajib; kutip kaca pecah dan paku dengan alatan sahaja.',
        sopId: 'SOP 2.1 / 6.3', sopTitle: 'Peralatan perlindungan · Serpihan tajam',
        sopQuote: 'Every volunteer wears rubber boots, thick gloves and a face mask. Nobody enters a house in sandals or bare feet. Pick up broken glass and nails with tools, never with bare hands.',
        noBlockerNote: true,
        tasks: ['Bersihkan sampah basah dan ranting di sekitar tepi halaman.', 'Muatkan sisa pukal basah ke dalam van atau lori 1 tan (diperlukan).', 'Elakkan bahagian air bertakung dalam sehingga air surut.'],
        tools: 'But getah, sarung tangan tebal, pelitup muka, pencakar, penyepit, kotak objek tajam bertanda, beg sampah',
        estimate: '4–5 sukarelawan · 4 jam', bulky: 'Ya — sisa halaman basah (perlu van atau lori)',
        seen: 'Rumah setingkat dikelilingi air banjir berlumpur dan serpihan basah.',
        fromNotes: 'Keluarga dengan kanak-kanak kecil; halaman masih digenangi air.',
        why: 'Keutamaan Peraturan 10: keluarga dengan kanak-kanak kecil; sisa pukal perlukan van/lori.'
      },
      {
        id: 'R3', area: 'Kg Contoh Air · 2 km', residents: 'Keluarga nelayan (5 orang)', priority: 'Disekat · Struktur', prioKind: 'bad',
        credit: 'Gambar: Ab Rahman, Wikimedia Commons, CC BY-SA 3.0',
        hazardKind: 'critical', hazardTitle: 'Struktur (dilaporkan): jangan masuk rumah atau titi sehingga diperiksa pihak berkuasa',
        hazardHandOff: 'Pemeriksaan struktur JKR atau Bomba. Tandakan rumah Belum sedia.',
        sopId: 'SOP 4.2', sopTitle: 'Serahan struktur',
        sopQuote: 'If you see any sign in 4.1, nobody enters until the authorities (JKR or Bomba) have checked the house. The coordinator marks the house Not ready.',
        noBlockerNote: false,
        tasks: ['Jangan hantar sukarelawan ke atas titi atau ke dalam rumah bertiang.', 'Rekodkan serahan pemeriksaan struktur kepada JKR / Bomba.', 'Nilai semula hanya selepas pengesahan bertulis daripada pihak berkuasa.'],
        tools: 'Tiada — penghantaran sukarelawan tidak dibenarkan',
        estimate: '0 sukarelawan (ditahan untuk pihak berkuasa)', bulky: 'Tidak',
        seen: 'Rumah kayu bertiang di atas air banjir dengan atap nipah rosak dan titi kayu.',
        fromNotes: 'Rumah kayu bertiang di atas air; atap rosak dan papan laluan longgar.',
        why: 'Peraturan wajib 4 & SOP 4.2: papan laluan longgar dan atap rosak.'
      }
    ]
  },
  assess: { build: 'Bina pelan pasukan' },
  plan: {
    heading: 'Semak dan luluskan pasukan',
    by: 'Setiap peraturan wajib disemak oleh kod · Dikemas kini 16 Dis 2026, 11:42 MYT',
    statReady: 'Sedia', statHandoff: 'Diserahkan (berlesen)', statNotReady: 'Belum sedia / disekat', approvedN: 'Diluluskan',
    dupTitle: 'Semak kemungkinan berganda',
    duplicates: 'Kemungkinan sukarelawan berganda dalam senarai: W04 Nadia / W10 Nadia R. Sahkan sebelum menugaskan kedua-duanya.',
    lblTransport: 'Pengangkutan', lblChecks: 'Semakan kod',
    approve: 'Luluskan pasukan ini', lockedTitle: 'Tidak boleh diluluskan — disekat oleh semakan kod',
    print: 'Cetak / Simpan PDF', replanTitle: 'Ubah pelan',
    replanHint: 'Ada kesilapan atau sukarelawan tidak dapat hadir? Nyatakan perubahan dalam satu ayat — pasukan dikemas kini dan kod menyemak semula setiap peraturan.',
    replanPlaceholder: 'cth. W02 Grace tidak dapat hadir · Pindahkan W05 ke B3 · Tambah seorang pembersih di R1',
    replanGo: 'Rancang semula', replanToast: 'Permintaan rancang semula diterima (lakaran): kod menyemak semula setiap peraturan.',
    volunteersTitle: 'Semakan sukarelawan (18) — keputusan kelayakan utama',
    colId: 'ID', colName: 'Nama', colStatus: 'Status', colRoles: 'Dikira sebagai', colWhy: 'Sebab',
    crews: [
      {
        key: 'R1', id: 'R1', area: 'Kg Contoh Seberang', day: 'Ahad, 20 Dis 2026 · 08:00–12:00',
        status: 'Sedia', kind: 'ok', sheetClass: '', canApprove: true,
        reason: 'Kesemua 7 peraturan wajib lulus semakan kod. Pasangan warga emas diutamakan (Peraturan 10); jurutera mengesahkan tiada kerosakan struktur. PPE wajib (SOP 6.2).',
        members: [
          { init: 'SY', id: 'W01', name: 'Syafiq', role: 'Ketua pasukan · kereta sendiri', cls: 'is-lead' },
          { init: 'GR', id: 'W02', name: 'Grace', role: 'Pertolongan cemas (sah 2027)', cls: '' },
          { init: 'ND', id: 'W04', name: 'Nadia', role: 'Pembersihan', cls: '' },
          { init: 'RS', id: 'W05', name: 'Rosnah', role: 'Pembersihan · pemandu', cls: '' }
        ],
        transport: 'Kereta Syafiq (4 tempat duduk kosong) · 400 m dari Surau Contoh Baru',
        checksSummary: '7 daripada 7 lulus (Layak, Peranan sah, Satu pasukan sahaja, Saiz 4/5, Ketua pasukan, Pertolongan cemas, Struktur)',
        checksFailed: '',
        wa: `*🏠 RUMAH R1 · Kg Contoh Seberang*\n📍 Kg Contoh Seberang, 400 m dari Surau\n🗓️ Ahad, 20 Dis · 08:00–12:00\n\n*👥 Pasukan*\n• Syafiq (ketua pasukan)\n• Grace (pertolongan cemas)\n• Nadia · Rosnah\n\n*✅ Tugasan*\n1. Bersihkan selut di halaman hadapan dan laluan masuk\n2. Cuci lantai ruang tamu dan perabot kayu\n3. Bungkus sisa basah jauh dari jalan\n\n*🧰 Bawa*\nBut getah, sarung tangan tebal, pelitup muka, penyodok, penyapu, penolak air, beg sampah, peti pertolongan cemas\n\n*⛔ Jangan*\n• Sentuh air banjir/lumpur tanpa but & sarung tangan → Tutup luka dengan plaster kalis air (SOP 6.2)\n• Ketua pasukan semak semasa tiba. Bekerja berpasangan. Laporkan kepada Syafiq.`
      },
      {
        key: 'B3', id: 'B3', area: 'Taman Contoh Permai', day: 'Ahad, 20 Dis 2026 · 08:00–12:00',
        status: 'Diserahkan · Elektrik', kind: 'handoff', sheetClass: 'is-handoff', canApprove: true,
        reason: 'Papan suis basah diserahkan kepada juruelektrik berlesen W03 Azman (sah 2028) mengikut SOP 3.1/3.2. W14 Siti Aminah ditugaskan sebagai pertolongan cemas sah (sijil W07 Kavitha tamat 10 Nov 2026).',
        members: [
          { init: 'PR', id: 'W17', name: 'Priyanka', role: 'Ketua pasukan · kereta sendiri', cls: 'is-lead' },
          { init: 'SA', id: 'W14', name: 'Siti Aminah', role: 'Pertolongan cemas (sah 2028)', cls: '' },
          { init: 'AZ', id: 'W03', name: 'Azman', role: 'Juruelektrik berlesen · serahan', cls: 'is-spec' },
          { init: 'MX', id: 'W12', name: 'Mei Xin', role: 'Pembersihan', cls: '' }
        ],
        transport: 'Kereta Priyanka (4 kerusi) + van Azman (2 kerusi) · 3 km dari surau',
        checksSummary: '6 daripada 6 lulus · Serahan elektrik dipenuhi W03 Azman (sah 2028)',
        checksFailed: '',
        wa: `*🏠 RUMAH B3 · Taman Contoh Permai*\n📍 Taman Contoh Permai, 3 km dari Surau\n🗓️ Ahad, 20 Dis · 08:00–12:00\n\n*👥 Pasukan*\n• Priyanka (ketua pasukan)\n• Siti Aminah (pertolongan cemas)\n• Azman (juruelektrik — serahan papan suis)\n• Mei Xin\n\n*✅ Tugasan*\n1. Tunggu di luar dapur sehingga Azman mematikan & memeriksa papan suis\n2. Bersihkan air berlumpur selepas bekalan disahkan diputuskan\n3. Jangan pasangkan palam peralatan basah\n\n*⛔ Jangan*\n• Sentuh soket, pendawaian atau papan suis → Serahkan kepada W03 Azman (SOP 3.1 / 3.2)\n\nBekerja berpasangan. Rehat 10 minit setiap jam. Laporkan kepada Priyanka.`
      },
      {
        key: 'R2', id: 'R2', area: 'Kg Contoh Baru', day: 'Ahad, 20 Dis 2026 · 08:00–12:00',
        status: 'Belum sedia', kind: 'bad', sheetClass: 'is-blocked', canApprove: false,
        reason: 'Sisa pukal memerlukan van atau lori 1 tan (W13 Rahman lapang Sabtu sahaja). Kekurangan ketua pasukan & pertolongan cemas sah, serta umur W15 Daniel “18+”.',
        members: [
          { init: 'HK', id: 'W11', name: 'Hakim', role: 'Cadangan · pembersihan', cls: '' },
          { init: 'DN', id: 'W15', name: 'Daniel', role: 'Sahkan umur sebenar (“18+”)', cls: 'is-spec' },
          { init: 'LF', id: 'W18', name: 'Lutfi', role: 'Cadangan · sokongan penghuni', cls: '' }
        ],
        transport: 'Kekurangan: lori 1 tan atau van kosong untuk sisa pukal',
        checksSummary: '1 lulus (Saiz pasukan)',
        checksFailed: 'Gagal: Van/lori, Ketua pasukan, Pertolongan cemas, Layak (umur W15)',
        lockNote: 'Cadangan sahaja: tidak boleh diluluskan sehingga kekurangan van/lori, peranan dan umur W15 diselesaikan.'
      },
      {
        key: 'R3', id: 'R3', area: 'Kg Contoh Air', day: 'Ahad, 20 Dis 2026 · Ditahan',
        status: 'Belum sedia · Diserahkan', kind: 'bad', sheetClass: 'is-blocked', canApprove: false,
        reason: 'Kemungkinan kerosakan struktur (atap nipah rosak, papan titi longgar di atas air). Peraturan wajib 4 & SOP 4.2: diserahkan kepada JKR / Bomba. Tiada krew dibenarkan masuk.',
        members: [],
        transport: 'Tiada penghantaran sehingga pelepasan struktur JKR atau Bomba',
        checksSummary: '',
        checksFailed: 'Gagal: Struktur (sekatan wajib SOP 4.2)',
        lockNote: 'Serahan struktur kepada JKR / Bomba. Kelulusan sukarelawan dikunci oleh kod.'
      }
    ],
    volunteers: [
      { id: 'W01', name: 'Syafiq (27)', status: 'Boleh ditugaskan', kind: 'ok', roles: 'ketua pasukan, pemandu', why: 'Ketua pasukan terlatih, kereta sendiri (4 kerusi), Ahad 8pg–12tgh.' },
      { id: 'W03', name: 'Azman (45)', status: 'Boleh ditugaskan', kind: 'ok', roles: 'juruelektrik, van', why: 'Lesen juruelektrik sah hingga 2028; serahan papan suis B3.' },
      { id: 'W06', name: 'Ahmad (17)', status: 'Tidak ditugaskan', kind: 'bad', roles: '–', why: 'Umur 17: bawah had minimum 18 tahun (Peraturan 2).' },
      { id: 'W07', name: 'Kavitha (29)', status: 'Sijil tamat', kind: 'warn', roles: 'pembersihan, pemandu', why: 'Sijil pertolongan cemas tamat 10 Nov 2026; tidak dikira pada 20 Dis (Peraturan 1).' },
      { id: 'W08', name: 'Jason (31)', status: 'Tidak ditugaskan', kind: 'bad', roles: 'ketua pasukan', why: 'Lapang selepas 2ptg sahaja (Peraturan 9).' },
      { id: 'W09', name: 'Farid (38)', status: 'Bukan juruelektrik', kind: 'warn', roles: 'pembersihan, pemandu', why: 'Lesen juruelektrik tamat 2025 (Peraturan 3).' },
      { id: 'W13', name: 'Rahman (34)', status: 'Tidak ditugaskan', kind: 'bad', roles: 'pemandu lori', why: 'Lapang Sabtu sahaja (Peraturan 9).' },
      { id: 'W15', name: 'Daniel (18+)', status: 'Tanya dahulu', kind: 'handoff', roles: '–', why: 'Umur ditulis “18+”; sahkan umur sebenar dahulu (Peraturan 2).' },
      { id: 'W16', name: 'Tan (kosong)', status: 'Tanya dahulu', kind: 'handoff', roles: '–', why: 'Umur tiada dalam senarai; sahkan umur sebenar dahulu.' }
    ]
  },
  brief: {
    title: 'Taklimat WhatsApp', lead: 'Dikemas kini secara langsung apabila anda meluluskan pasukan.',
    none: 'Tandakan “Luluskan pasukan ini” pada R1 atau B3 untuk menjana taklimat WhatsApp.',
    waSub: 'Sedia dihantar kepada ketua pasukan',
    copy: 'Salin', copied: 'Disalin', wa: 'Hantar via WhatsApp'
  }
};
})(window.CCM = window.CCM || {});
