// 유물 형태 — 렌더 분기의 단일 출처. DESIGN_BIBLE §5 참조.
//  book  = 선장본(thread-bound) · scroll = 두루마리 · stele = 석각 · set = 다권 책갑
export type ArtifactForm = 'book' | 'scroll' | 'stele' | 'set';

export interface Book {
  id: string;
  title: string;
  titleEn: string;
  author: string;
  era: string;
  year: string;
  description: string;
  significance: string;
  dimensions: string;
  material: string;
  currentBid: number;
  startingBid: number;
  bidHistory: BidEntry[];
  coverColor: number;
  spineColor: number;
  pageColor: number;
  bookSize: [width: number, height: number, depth: number];
  roomId: string;
  unescoRegistered: boolean;
  nationalTreasureNo?: string;
  /** 렌더 형태 — book이 기본. ArtifactPedestal이 이 값으로 모델을 분기한다. */
  form: ArtifactForm;
}

export interface BidEntry {
  bidder: string;
  amount: number;
  timestamp: string;
}

function formatKRW(n: number): string {
  if (n >= 1_000_000_000_000) return `₩ ${(n / 1_000_000_000_000).toFixed(0)}조`;
  if (n >= 100_000_000_000) return `₩ ${(n / 1_000_000_000).toFixed(0)}B`;
  if (n >= 1_000_000_000) return `₩ ${(n / 1_000_000_000).toFixed(1)}B`;
  return `₩ ${n.toLocaleString()}`;
}

export { formatKRW };

export const books: Book[] = [
  // ── 인쇄의 기원 (Printing) ──
  {
    id: 'mugujeonggwang',
    title: '무구정광대다라니경',
    titleEn: 'Great Dharani Sutra',
    author: '통일신라 (751년 이전)',
    era: '통일신라',
    year: '751년 이전',
    description: '세계에서 가장 오래된 목판 인쇄물. 불국사 석가탑에서 발견된 두루마리로, 동아시아 인쇄 문화의 기원을 증명하는 유일무이한 유물.',
    significance: '세계 최고(最古) 목판 인쇄물. 인류 인쇄 역사의 시작점.',
    dimensions: '가로 8cm × 세로 620cm (두루마리)',
    material: '닥나무 종이, 목판 인쇄',
    currentBid: 52_000_000_000,
    startingBid: 30_000_000_000,
    bidHistory: [
      { bidder: 'AsiaCurator', amount: 52_000_000_000, timestamp: '5분 전' },
      { bidder: 'GyeongjuFdn', amount: 45_000_000_000, timestamp: '1시간 전' },
    ],
    coverColor: 0x8B5A3A,
    spineColor: 0x6B3A1A,
    pageColor: 0xd4c8a0,
    bookSize: [0.55, 0.75, 0.07],
    roomId: 'printing',
    unescoRegistered: false,
    nationalTreasureNo: '국보 제126호',
    form: 'scroll',
  },
  {
    id: 'jikji',
    title: '직지심체요절',
    titleEn: 'Jikji',
    author: '백운화상 (1377)',
    era: '고려시대',
    year: '1377년',
    description: '세계에서 가장 오래된 금속활자 인쇄본. 구텐베르크 성경보다 78년 앞선 인류 인쇄 역사의 걸작.',
    significance: '유네스코 세계기록유산. 금속활자 인쇄의 기원.',
    dimensions: '24.6cm × 17.0cm',
    material: '금속활자 인쇄, 한지',
    currentBid: 38_000_000_000,
    startingBid: 20_000_000_000,
    bidHistory: [
      { bidder: 'Collector_KR', amount: 38_000_000_000, timestamp: '2분 전' },
      { bidder: 'BibliophileNY', amount: 35_500_000_000, timestamp: '14분 전' },
    ],
    coverColor: 0xA82828,
    spineColor: 0x881818,
    pageColor: 0xddd0b8,
    bookSize: [0.65, 0.9, 0.13],
    roomId: 'printing',
    unescoRegistered: true,
    form: 'book',
  },
  {
    id: 'worin',
    title: '월인천강지곡',
    titleEn: 'Songs of the Moon\'s Reflection',
    author: '세종대왕 (1447)',
    era: '조선시대',
    year: '1447년',
    description: '세종대왕이 한글로 지은 최초의 찬불가. 석가모니의 일대기를 583수의 노래로 엮은 장편 서사시.',
    significance: '한글 초기 문헌. 세종대왕 친작.',
    dimensions: '32.3cm × 20.3cm',
    material: '목판 인쇄, 한지',
    currentBid: 18_000_000_000,
    startingBid: 10_000_000_000,
    bidHistory: [
      { bidder: 'SeoulMuseum', amount: 18_000_000_000, timestamp: '8분 전' },
    ],
    coverColor: 0x9A3E2A,
    spineColor: 0x7A2E1A,
    pageColor: 0xd8c8a4,
    bookSize: [0.6, 0.85, 0.11],
    roomId: 'printing',
    unescoRegistered: false,
    nationalTreasureNo: '국보 제320호',
    form: 'book',
  },

  // ── 왕실 기록 (Royal) ──
  {
    id: 'sillok',
    title: '조선왕조실록',
    titleEn: 'Annals of the Joseon Dynasty',
    author: '조선 사관 (1413–1865)',
    era: '조선시대',
    year: '1413–1865년 (472년간)',
    description: '472년간의 역사를 1,893권에 담은 편년체 역사서. 단일 왕조의 연속 기록으로 세계 최장.',
    significance: '유네스코 세계기록유산. 세계 최장 단일 왕조 기록.',
    dimensions: '1,893권 888책',
    material: '활자 인쇄 및 필사, 한지',
    currentBid: 200_000_000_000,
    startingBid: 100_000_000_000,
    bidHistory: [
      { bidder: 'KR_NatArchive', amount: 200_000_000_000, timestamp: '방금' },
    ],
    coverColor: 0x2A2A5A,
    spineColor: 0x1A1A4A,
    pageColor: 0xd0c8b8,
    bookSize: [0.8, 1.05, 0.28],
    roomId: 'royal',
    unescoRegistered: true,
    nationalTreasureNo: '국보 제151호',
    form: 'set',
  },
  {
    id: 'seungjeongwon',
    title: '승정원일기',
    titleEn: 'Diary of the Royal Secretariat',
    author: '승정원 (1623–1910)',
    era: '조선시대',
    year: '1623–1910년 (288년간)',
    description: '3,243책으로 이루어진 세계 최대 분량의 단일 연대기. 왕의 일거수일투족과 국정을 기록한 1차 사료.',
    significance: '유네스코 세계기록유산. 세계 최대 연대기.',
    dimensions: '3,243책',
    material: '필사, 한지',
    currentBid: 85_000_000_000,
    startingBid: 50_000_000_000,
    bidHistory: [
      { bidder: 'Heritage_East', amount: 85_000_000_000, timestamp: '12분 전' },
    ],
    coverColor: 0x2E3858,
    spineColor: 0x1E2848,
    pageColor: 0xccc4b4,
    bookSize: [0.75, 1.0, 0.22],
    roomId: 'royal',
    unescoRegistered: true,
    nationalTreasureNo: '국보 제303호',
    form: 'set',
  },
  {
    id: 'uigwe',
    title: '의궤',
    titleEn: 'Royal Protocols of the Joseon Dynasty',
    author: '조선 의궤청',
    era: '조선시대',
    year: '16~19세기',
    description: '왕실 행사를 글과 그림으로 상세히 기록한 의례 보고서. 절차, 참여자, 비용까지 담은 시각 기록 유산.',
    significance: '유네스코 세계기록유산. 시각 기록 문화의 정수.',
    dimensions: '약 4,000여 책',
    material: '필사, 채색 삽화, 한지',
    currentBid: 45_000_000_000,
    startingBid: 25_000_000_000,
    bidHistory: [
      { bidder: 'RoyalHeritage', amount: 45_000_000_000, timestamp: '20분 전' },
    ],
    coverColor: 0x3A3A6A,
    spineColor: 0x2A2A5A,
    pageColor: 0xd4ccbc,
    bookSize: [0.7, 0.95, 0.18],
    roomId: 'royal',
    unescoRegistered: true,
    form: 'set',
  },

  // ── 사상과 언어 (Thought) ──
  {
    id: 'hunminjeongeum',
    title: '훈민정음 해례본',
    titleEn: 'Hunminjeongeum Haeryebon',
    author: '세종대왕 (1446)',
    era: '조선시대',
    year: '1446년',
    description: '한글 창제의 원리와 사용법을 설명한 해설서. 과학적 문자 체계의 증명.',
    significance: '유네스코 세계기록유산. 국보 제70호. 한글 창제 원리서.',
    dimensions: '32.3cm × 20.0cm',
    material: '목판 인쇄, 한지',
    currentBid: 100_000_000_000,
    startingBid: 50_000_000_000,
    bidHistory: [
      { bidder: 'NatMuseum_KR', amount: 100_000_000_000, timestamp: '1분 전' },
      { bidder: 'Heritage_East', amount: 88_000_000_000, timestamp: '8분 전' },
    ],
    coverColor: 0x2B5A3D,
    spineColor: 0x1B4A2D,
    pageColor: 0xd8d0c0,
    bookSize: [0.7, 0.95, 0.12],
    roomId: 'thought',
    unescoRegistered: true,
    nationalTreasureNo: '국보 제70호',
    form: 'book',
  },
  {
    id: 'samgukyusa',
    title: '삼국유사',
    titleEn: 'Memorabilia of the Three Kingdoms',
    author: '일연 (1281)',
    era: '고려시대',
    year: '1281년',
    description: '고조선 단군신화부터 삼국시대의 역사와 설화를 담은 역사서. 단군 이야기가 처음 기록된 유일한 사료.',
    significance: '단군신화 최초 기록. 한국 고대사 필수 사료.',
    dimensions: '약 30cm × 20cm',
    material: '목판 인쇄, 한지',
    currentBid: 28_000_000_000,
    startingBid: 15_000_000_000,
    bidHistory: [
      { bidder: 'HistoryFdn', amount: 28_000_000_000, timestamp: '15분 전' },
    ],
    coverColor: 0x3A6A4A,
    spineColor: 0x2A5A3A,
    pageColor: 0xd4ccb8,
    bookSize: [0.65, 0.9, 0.16],
    roomId: 'thought',
    unescoRegistered: false,
    nationalTreasureNo: '국보 제306호',
    form: 'book',
  },
  {
    id: 'yongbi',
    title: '용비어천가',
    titleEn: 'Songs of the Dragons Flying to Heaven',
    author: '정인지 외 (1447)',
    era: '조선시대',
    year: '1447년',
    description: '한글로 쓰인 최초의 서사시. 조선 건국의 정당성을 125장의 악장으로 노래한 기념비적 작품.',
    significance: '한글 최초 서사시. 조선 건국 서사.',
    dimensions: '10권 5책',
    material: '목판 인쇄, 한지',
    currentBid: 22_000_000_000,
    startingBid: 12_000_000_000,
    bidHistory: [
      { bidder: 'BookLover_KR', amount: 22_000_000_000, timestamp: '30분 전' },
    ],
    coverColor: 0x2E5838,
    spineColor: 0x1E4828,
    pageColor: 0xd0c8b0,
    bookSize: [0.6, 0.85, 0.12],
    roomId: 'thought',
    unescoRegistered: false,
    form: 'book',
  },

  // ── 의학과 과학 (Science) ──
  {
    id: 'dongeuibogam',
    title: '동의보감',
    titleEn: 'Dongui Bogam',
    author: '허준 (1613)',
    era: '조선시대',
    year: '1613년',
    description: '동아시아 의학의 집대성. 25권 25책. 400년이 지난 지금도 한의학의 근간.',
    significance: '유네스코 세계기록유산. 동아시아 의학 백과.',
    dimensions: '25권 25책',
    material: '목활자 인쇄, 한지',
    currentBid: 15_000_000_000,
    startingBid: 8_000_000_000,
    bidHistory: [
      { bidder: 'MedHistory_JP', amount: 15_000_000_000, timestamp: '3분 전' },
    ],
    coverColor: 0x5A4228,
    spineColor: 0x4A3218,
    pageColor: 0xd8d0b8,
    bookSize: [0.75, 1.0, 0.2],
    roomId: 'science',
    unescoRegistered: true,
    form: 'book',
  },
  {
    id: 'hyangyak',
    title: '향약집성방',
    titleEn: 'Compilation of Native Medicinal Prescriptions',
    author: '유효통 외 (1433)',
    era: '조선시대',
    year: '1433년',
    description: '세종대에 편찬된 한국 최대의 한방 의학서. 향토 약재 활용법을 집대성한 독자적 의료 체계.',
    significance: '조선 독자 의료 체계의 기반서.',
    dimensions: '85권 30책',
    material: '목판 인쇄, 한지',
    currentBid: 8_000_000_000,
    startingBid: 4_000_000_000,
    bidHistory: [
      { bidder: 'TradMed_KR', amount: 8_000_000_000, timestamp: '25분 전' },
    ],
    coverColor: 0x6A522E,
    spineColor: 0x5A421E,
    pageColor: 0xd4c8a8,
    bookSize: [0.65, 0.9, 0.17],
    roomId: 'science',
    unescoRegistered: false,
    form: 'book',
  },
  {
    id: 'cheonsang',
    title: '천상열차분야지도',
    titleEn: 'Cheonsang Yeolcha Bunyajido',
    author: '조선 서운관 (1395)',
    era: '조선시대',
    year: '1395년',
    description: '1,467개의 별을 돌에 새긴 동양 최고(最古) 석각 천문도. 고구려 천문도를 바탕으로 제작.',
    significance: '국보 제228호. 동양 최고 석각 천문도.',
    dimensions: '가로 122.5cm × 세로 211cm (석각)',
    material: '대리석 각인 (탁본 전시)',
    currentBid: 35_000_000_000,
    startingBid: 20_000_000_000,
    bidHistory: [
      { bidder: 'AstroHeritage', amount: 35_000_000_000, timestamp: '7분 전' },
    ],
    coverColor: 0x4A3E20,
    spineColor: 0x3A2E10,
    pageColor: 0xccc4a8,
    bookSize: [0.85, 0.65, 0.06],
    roomId: 'science',
    unescoRegistered: false,
    nationalTreasureNo: '국보 제228호',
    form: 'stele',
  },
];

export function getBooksByRoom(roomId: string): Book[] {
  return books.filter((b) => b.roomId === roomId);
}

export function getBookById(id: string): Book | undefined {
  return books.find((b) => b.id === id);
}
