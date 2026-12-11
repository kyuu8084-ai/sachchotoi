import habitNightLampImg from '../assets/images/anime_night_reading_1796991720169.jpg';
import habitCoffeeNotebookImg from '../assets/images/anime_morning_cafe_journal_1796991720945.jpg';
import habitCommuteEreaderImg from '../assets/images/anime_commute_ereader_1796991722348.jpg';
import habitLibraryStacksImg from '../assets/images/anime_library_sanctuary_1796991723027.jpg';
import habitHeadphonesWalkImg from '../assets/images/anime_audiobook_walk_1796991722653.jpg';
import habitBookBedsideImg from '../assets/images/anime_bedside_dream_1796991722424.jpg';

export type VortexCardLayout = 'band' | 'side' | 'full';
export type VortexArtMotif =
  | 'waves'
  | 'focus'
  | 'parallel'
  | 'streak'
  | 'sanctuary'
  | 'journal'
  | 'twomin'
  | 'barrier';

export interface VortexStat {
  value: string;
  label: string;
}

export interface ReadingVortexItem {
  id: string;
  brand: string;
  title: string;
  headline: [string, string];
  layout: VortexCardLayout;
  color: string;
  ink: string;
  focusY: number;
  role: string;
  channels: string;
  year: string;
  stats: [VortexStat, VortexStat];
  caseText: string;
  photoSrc?: string;
  motif?: VortexArtMotif;
  targetSectionId: string;
}

export const HABIT_PHOTOS = {
  nightLamp: habitNightLampImg,
  coffeeNotebook: habitCoffeeNotebookImg,
  commuteEreader: habitCommuteEreaderImg,
  libraryStacks: habitLibraryStacksImg,
  headphonesWalk: habitHeadphonesWalkImg,
  bookBedside: habitBookBedsideImg,
};

export const READING_VORTEX_ITEMS: ReadingVortexItem[] = [
  {
    id: '01-nhip-dem',
    brand: 'Nhịp Đêm',
    title: '22:00 – 23:30: Đọc Thay Màn Hình',
    headline: ['Đọc chậm,', 'ngủ sâu hơn.'],
    layout: 'band',
    color: '#D01C35',
    ink: '#FFF3F1',
    focusY: 0.55,
    role: 'Khung giờ vàng',
    channels: 'Sách giấy · Đèn ấm · Trước ngủ',
    year: '22:00',
    stats: [
      { value: '-68%', label: 'giảm căng thẳng sau 6 phút' },
      { value: '20p', label: 'thay thế lướt điện thoại' },
    ],
    caseText:
      'Thay thế 20 phút cuộn màn hình trước khi ngủ bằng vài trang sách giấy giúp hạ nhịp tim, cắt ánh sáng xanh và đưa não bộ vào trạng thái nghỉ ngơi sâu tự nhiên.',
    photoSrc: habitNightLampImg,
    targetSectionId: 'chuong-02-hinh-thuc',
  },
  {
    id: '02-vi-thoi-gian',
    brand: 'Vi Thời Gian',
    title: '15–20 Phút Cộng Dồn Mỗi Ngày',
    headline: ['Ít mỗi ngày,', 'đầy cả năm.'],
    layout: 'full',
    color: '#FF5A3C',
    ink: '#FFF6F0',
    focusY: 0.58,
    role: 'Phương pháp đọc vi mô',
    channels: 'Giờ nghỉ · Di chuyển · Cuối ngày',
    year: '15–20p',
    stats: [
      { value: '+29', label: 'cuốn sách hoàn thành / năm' },
      { value: '7.300', label: 'trang tích lũy đều đặn' },
    ],
    caseText:
      'Đa số người trẻ duy trì thói quen đọc bền vững không nhờ 2 tiếng liên tục mỗi ngày, mà nhờ tận dụng những khoảng vi thời gian 15–20 phút rải rác suốt tuần.',
    photoSrc: habitBookBedsideImg,
    targetSectionId: 'chuong-04-thuc-hanh',
  },
  {
    id: '03-sach-giay',
    brand: 'Sách Giấy',
    title: 'Xúc Giác Mực In & Trang Giấy Ngà',
    headline: ['Chạm vào', 'từng trang giấy.'],
    layout: 'side',
    color: '#E5E5E0',
    ink: '#141414',
    focusY: 0.45,
    role: 'Hình thức truyền thống',
    channels: 'Xúc giác · Ghi nhớ không gian',
    year: '62%',
    stats: [
      { value: '78.4%', label: 'yêu thích cảm giác sách giấy' },
      { value: '31.2%', label: 'tỷ lệ chọn đọc thường xuyên' },
    ],
    caseText:
      'Dù truyện online chiếm 32,3% và sách giấy 31,2%, giới trẻ vẫn ưu ái sách in khi cần sự tĩnh lặng vì cảm giác lật trang giúp não định vị và khắc sâu trí nhớ tốt hơn.',
    photoSrc: habitLibraryStacksImg,
    targetSectionId: 'chuong-02-hinh-thuc',
  },
  {
    id: '04-marginalia',
    brand: 'Marginalia',
    title: 'Đối Thoại Bên Lề Với Tác Giả',
    headline: ['Ghi bên lề,', 'nhớ thật lâu.'],
    layout: 'band',
    color: '#A3967F',
    ink: '#141414',
    focusY: 0.5,
    role: 'Đọc chủ động',
    channels: 'Bút chì · Gạch chân · Suy ngẫm',
    year: 'Active',
    stats: [
      { value: '3x', label: 'khả năng nhớ ý cốt lõi' },
      { value: '1', label: 'câu tâm đắc mỗi tối' },
    ],
    caseText:
      'Cầm một cây bút chì mềm khi đọc giúp bạn đặt câu hỏi ngay bên lề trang giấy, biến cuốn sách tĩnh lặng thành bản đồ tư duy mang dấu ấn cá nhân.',
    photoSrc: habitCoffeeNotebookImg,
    targetSectionId: 'chuong-03-phuong-phap',
  },
  {
    id: '05-e-ink-commute',
    brand: 'Đọc Di Động',
    title: 'Ebook & E-Ink Trên Chuyến Xe Sáng',
    headline: ['Mọi chuyến đi', 'là một chương.'],
    layout: 'full',
    color: '#B3122B',
    ink: '#FFF1F1',
    focusY: 0.42,
    role: 'Tận dụng di chuyển',
    channels: 'Ebook · Máy đọc sách · Xe buýt',
    year: '48%',
    stats: [
      { value: '48%', label: 'kết hợp đọc E-ink song song' },
      { value: '32.3%', label: 'đọc qua nền tảng trực tuyến' },
    ],
    caseText:
      'Mang theo cả thư viện trong túi áo giúp 20 phút ngồi xe buýt hay chờ đợi giữa giờ trở thành khoảng đọc nhẹ nhàng, không tốn thêm quỹ thời gian bận rộn.',
    photoSrc: habitCommuteEreaderImg,
    targetSectionId: 'chuong-02-hinh-thuc',
  },
  {
    id: '06-sach-noi',
    brand: 'Sách Nói',
    title: 'Đọc Bằng Thính Giác Khi Dạo Bước',
    headline: ['Nghe tri thức', 'giữa nhịp phố.'],
    layout: 'side',
    color: '#7A1020',
    ink: '#FFEDEF',
    focusY: 0.48,
    role: 'Đa phương tiện',
    channels: 'Audiobook · Podcast · Đi bộ',
    year: '35%',
    stats: [
      { value: '35%', label: 'tỷ lệ người trẻ nghe tăng nhanh' },
      { value: '1.25x', label: 'tốc độ nghe phổ biến nhất' },
    ],
    caseText:
      'Khi đôi mắt đã mỏi sau 8 tiếng nhìn màn hình học tập và làm việc, audiobook và podcast sách mở ra cách nạp tri thức nhẹ nhàng lúc chạy bộ hay nấu ăn.',
    photoSrc: habitHeadphonesWalkImg,
    targetSectionId: 'chuong-02-hinh-thuc',
  },
  {
    id: '07-quy-tac-2-phut',
    brand: 'Quy Tắc 2 Phút',
    title: 'Mở Sách Và Đọc Đúng 1 Trang',
    headline: ['Chỉ 2 phút', 'phá vỡ sức ì.'],
    layout: 'band',
    color: '#E5E5E0',
    ink: '#141414',
    focusY: 0.5,
    role: 'Chiến lược khởi động',
    channels: 'Atomic Habits · Chống trì hoãn',
    year: '02:00',
    stats: [
      { value: '2p', label: 'ngưỡng ma sát tối thiểu' },
      { value: '1', label: 'trang sách mở đầu mỗi tối' },
    ],
    caseText:
      'Đừng tự áp lực phải đọc 50 trang ngay lập tức. Hãy cam kết mở sách ra và đọc đúng 1 trang trong 2 phút — khi vượt qua sức ì ban đầu, quán tính tự nhiên sẽ dẫn bạn đi tiếp.',
    motif: 'twomin',
    targetSectionId: 'chuong-03-phuong-phap',
  },
  {
    id: '08-thoat-bay-so',
    brand: 'Thoát Bẫy Số',
    title: 'Giải Mã 39,1% Rào Cản Từ Màn Hình',
    headline: ['Cất điện thoại,', 'mở trang giấy.'],
    layout: 'full',
    color: '#A3967F',
    ink: '#141414',
    focusY: 0.5,
    role: 'Khảo sát rào cản',
    channels: '24,1% Điện thoại · 15% Video ngắn',
    year: '39.1%',
    stats: [
      { value: '24.1%', label: 'bị thông báo điện thoại làm phân tâm' },
      { value: '15.0%', label: 'chọn video ngắn thay vì đọc' },
    ],
    caseText:
      'Khảo sát 100 bạn trẻ chỉ ra 39,1% lý do đọc ít đến từ màn hình và video ngắn. Giải pháp hiệu quả nhất là đặt điện thoại ở bàn ngoài khi bước vào phiên đọc.',
    motif: 'barrier',
    targetSectionId: 'chuong-01-trac-nghiem',
  },
  {
    id: '09-song-nao',
    brand: 'Thần Kinh Học',
    title: 'Vỏ Não Kết Nối Synapse Khi Đọc Sâu',
    headline: ['Tái cấu trúc', 'từ bên trong.'],
    layout: 'side',
    color: '#FF5A3C',
    ink: '#FFF6F0',
    focusY: 0.5,
    role: 'Khoa học nhận thức',
    channels: 'Neuroplasticity · Theory of Mind',
    year: 'Sussex',
    stats: [
      { value: '6p', label: 'để nhịp tim & cơ bắp giãn ra' },
      { value: '+1.000', label: 'từ vựng bồi đắp tự nhiên / năm' },
    ],
    caseText:
      'Theo Đại học Sussex, đọc sách tĩnh lặng giảm stress mạnh hơn cả nghe nhạc hay đi dạo, đồng thời kích thích tính dẻo thần kinh và năng lực thấu cảm.',
    motif: 'waves',
    targetSectionId: 'chuong-02-hinh-thuc',
  },
  {
    id: '10-phuong-phap-sq3r',
    brand: 'Mô Hình SQ3R',
    title: 'Survey · Question · Read · Recite · Review',
    headline: ['Đọc có mục đích,', 'nhớ trọn ý.'],
    layout: 'band',
    color: '#949291',
    ink: '#111111',
    focusY: 0.5,
    role: 'Kỹ thuật đọc sâu',
    channels: '5 bước · Hệ thống tri thức',
    year: 'SQ3R',
    stats: [
      { value: '5', label: 'bước đọc chủ động bài bản' },
      { value: '3', label: 'ý chính tóm tắt sau mỗi chương' },
    ],
    caseText:
      'Lướt mục lục trước khi đọc, đặt 2–3 câu hỏi kỳ vọng rồi tự nhắc lại bằng ngôn từ của chính mình giúp biến thông tin rời rạc thành hiểu biết lâu dài.',
    motif: 'focus',
    targetSectionId: 'chuong-03-phuong-phap',
  },
  {
    id: '11-doc-song-song',
    brand: 'Đọc Song Song',
    title: '2–3 Cuốn Theo Nhịp Tâm Trạng',
    headline: ['Ban ngày kỹ năng,', 'tối tiểu thuyết.'],
    layout: 'full',
    color: '#D01C35',
    ink: '#FFF3F1',
    focusY: 0.5,
    role: 'Nhịp điệu linh hoạt',
    channels: 'Phi hư cấu · Tản văn · Truyện',
    year: '2–3',
    stats: [
      { value: '60%', label: 'số trang đọc bứt tốc cuối tuần' },
      { value: '2–3', label: 'đầu sách luân phiên theo cảm xúc' },
    ],
    caseText:
      'Thay vì tự trói mình vào một cuốn sách dày dễ gây ngán, đọc song song sách thực hành ban ngày và tiểu thuyết nhẹ nhàng buổi tối giữ ngọn lửa hứng thú luôn tươi mới.',
    motif: 'parallel',
    targetSectionId: 'chuong-02-hinh-thuc',
  },
  {
    id: '12-lo-trinh-21-ngay',
    brand: '21 Ngày Bền',
    title: 'Ba Tuần Hình Thành Phản Xạ Tự Nhiên',
    headline: ['Bện một sợi', 'dây thừng mỗi ngày.'],
    layout: 'side',
    color: '#F2F0EA',
    ink: '#B3122B',
    focusY: 0.5,
    role: 'Checklist thực hành',
    channels: 'Tuần 1 Khởi động · Tuần 3 Đọc sâu',
    year: '21 ngày',
    stats: [
      { value: '3', label: 'tuần chuyển hóa nhịp sinh hoạt' },
      { value: '9', label: 'nhiệm vụ nhỏ dễ hoàn thành' },
    ],
    caseText:
      'Đi từ 5–10 phút làm quen ở tuần 1, lên 15–20 phút đều đặn ở tuần 2 và chạm ngưỡng 30 phút đọc sâu không xao nhãng ở tuần 3.',
    motif: 'streak',
    targetSectionId: 'chuong-04-thuc-hanh',
  },
  {
    id: '13-khong-gian-doc',
    brand: 'Góc Đọc Riêng',
    title: 'Môi Trường Định Hình Hành Vi Đọc',
    headline: ['Đặt sách trên gối,', 'tạo điểm kích hoạt.'],
    layout: 'band',
    color: '#C9A27A',
    ink: '#141414',
    focusY: 0.5,
    role: 'Thiết kế thói quen',
    channels: '27,5% Cần yên tĩnh · Ánh đèn vàng',
    year: '27.5%',
    stats: [
      { value: '27.5%', label: 'cần không gian yên tĩnh để đọc thêm' },
      { value: '74%', label: 'đọc để chữa lành & tái tạo tinh thần' },
    ],
    caseText:
      'Đặt cuốn sách đang đọc dở ngay trên gối hoặc cạnh ly cà phê sáng biến không gian sống thành lời nhắc thị giác tự nhiên, thay thế thói quen cầm điện thoại.',
    photoSrc: habitLibraryStacksImg,
    targetSectionId: 'chuong-03-phuong-phap',
  },
  {
    id: '14-4-kieu-doc-gia',
    brand: '4 Kiểu Độc Giả',
    title: 'Trắc Nghiệm & Nhật Ký Đọc Cá Nhân',
    headline: ['Thấu hiểu gu,', 'nuôi dưỡng thói quen.'],
    layout: 'full',
    color: '#7A1020',
    ink: '#FFEDEF',
    focusY: 0.5,
    role: 'Hồ sơ & Công cụ',
    channels: 'Trắc nghiệm · Máy tính · Nhật ký',
    year: '4 kiểu',
    stats: [
      { value: '36.3%', label: 'sẽ đọc nhiều hơn nếu đúng gu' },
      { value: '100%', label: 'lưu tiến độ trực tiếp trên trình duyệt' },
    ],
    caseText:
      'Bạn là Độc giả Thông thái, Kết nối, Thực dụng hay Mơ mộng? Hãy làm bài trắc nghiệm 3 câu, tính tiềm năng trang sách mỗi năm và lưu nhật ký ngay bên dưới.',
    motif: 'journal',
    targetSectionId: 'chuong-01-trac-nghiem',
  },
];
