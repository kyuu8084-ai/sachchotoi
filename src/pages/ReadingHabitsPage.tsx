import React, { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  BookOpen,
  Headphones,
  Tablet,
  Moon,
  Bus,
  Coffee,
  Sparkles,
  ArrowRight,
  Zap,
  Lightbulb,
  Target,
  Check,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from 'framer-motion';
import ReadingVortexHero from '../components/ReadingVortexHero';
import ReadingJournal from '../components/ReadingJournal';
import SurveyDeductionBanner from '../components/SurveyDeductionBanner';
import { HABIT_PHOTOS } from '../data/readingVortexData';
import { PageId } from '../types';

interface ReadingHabitsPageProps {
  onNavigate: (page: PageId) => void;
}

type ReaderType = 'scholar' | 'butterfly' | 'practical' | 'escapist';
type WorkbenchTab = 'formats' | 'rhythm' | 'neuro';

const HABIT_CHECKLIST_STORAGE_KEY = 'doc_va_tre_21day_checklist';

const QUIZ_QUESTIONS = [
  {
    question: 'Bạn thường chọn một cuốn sách mới dựa trên tiêu chí nào?',
    options: [
      { label: 'Để giải quyết vấn đề cụ thể hoặc rèn kỹ năng mới', type: 'practical' },
      { label: 'Vì tò mò trước một chủ đề sâu sắc, lịch sử hoặc học thuật', type: 'scholar' },
      { label: 'Để tạm rời thực tại và sống trọn trong một thế giới khác', type: 'escapist' },
      { label: 'Theo gợi ý từ bạn bè hoặc những tựa sách lan tỏa trên BookTok', type: 'butterfly' },
    ],
  },
  {
    question: 'Bạn thích nhịp độ kể chuyện của cuốn sách như thế nào?',
    options: [
      { label: 'Chậm rãi, giàu tầng nghĩa triết lý và khoảng lặng suy ngẫm', type: 'scholar' },
      { label: 'Nhanh, cuốn hút với nhiều nút thắt và bất ngờ liên tục', type: 'escapist' },
      { label: 'Rõ ràng, mạch lạc và đi thẳng vào nguyên lý thực hành', type: 'practical' },
      { label: 'Nhẹ nhàng, gần gũi, dễ đọc vào cuối ngày mệt mỏi', type: 'butterfly' },
    ],
  },
  {
    question: 'Khoảnh khắc bắt gặp một đoạn văn tâm đắc, bạn thường làm gì?',
    options: [
      { label: 'Ghi chú lại nguyên tắc để áp dụng vào công việc hoặc thói quen', type: 'practical' },
      { label: 'Ghi chú bên lề (marginalia) và suy nghĩ về lập luận của tác giả', type: 'scholar' },
      { label: 'Dừng lại thật lâu để cảm nhận dư âm cảm xúc của câu chữ', type: 'escapist' },
      { label: 'Chụp lại trang sách, gạch chân và chia sẻ với bạn bè', type: 'butterfly' },
    ],
  },
];

const READER_TYPES: Record<
  ReaderType,
  {
    code: string;
    title: string;
    english: string;
    desc: string;
    advice: string;
    suggestedMinutes: number;
    icon: typeof BookOpen;
  }
> = {
  scholar: {
    code: '01',
    title: 'Độc giả Thông thái',
    english: 'The Scholar',
    desc: 'Bạn tìm đến trang sách để chạm vào chiều sâu tri thức và đối thoại cùng tư tưởng lớn. Bạn không ngại những tác phẩm dày và đòi hỏi sự tập trung cao.',
    advice: 'Hãy xen kẽ một tập truyện ngắn hoặc tản văn nhẹ nhàng vào cuối tuần để tâm trí được thả lỏng tự nhiên.',
    suggestedMinutes: 30,
    icon: BookOpen,
  },
  butterfly: {
    code: '02',
    title: 'Độc giả Kết nối',
    english: 'The Social Reader',
    desc: 'Với bạn, đọc sách là cầu nối văn hóa sống động. Bạn hào hứng khám phá các đầu sách thịnh hành và thích lan tỏa cảm hứng đọc tới cộng đồng.',
    advice: 'Thử áp dụng quy tắc 15 phút cất điện thoại sang phòng khác để rèn khả năng đọc sâu liền mạch.',
    suggestedMinutes: 15,
    icon: Sparkles,
  },
  practical: {
    code: '03',
    title: 'Độc giả Thực dụng',
    english: 'The Practical Learner',
    desc: 'Sách là bộ công cụ nâng cấp tư duy và hiệu suất của bạn. Bạn ưu tiên những hệ thống phương pháp rõ ràng có thể thử nghiệm ngay trong đời sống.',
    advice: 'Đôi khi một cuốn tiểu thuyết hay lại mở ra góc nhìn sáng tạo và sự thấu cảm mà sách kỹ năng không thể thay thế.',
    suggestedMinutes: 20,
    icon: Target,
  },
  escapist: {
    code: '04',
    title: 'Độc giả Mơ mộng',
    english: 'The Imaginative Reader',
    desc: 'Trang sách là không gian trú ẩn an toàn và giàu cảm xúc nhất của bạn, nơi trí tưởng tượng tự do du hành qua hàng nghìn cuộc đời khác nhau.',
    advice: 'Hãy thử ghi lại 1 câu trích dẫn chạm tim nhất mỗi tối vào Nhật ký đọc sách để lưu giữ hành trình cảm xúc.',
    suggestedMinutes: 25,
    icon: Moon,
  },
};

const ROADMAP_WEEKS = [
  {
    week: 'Tuần 01 · Ngày 1–7',
    phase: 'Khởi động & Phá vỡ sức ì',
    goal: 'Thiết lập phản xạ mở sách',
    tasks: [
      { id: 'w1-1', text: 'Đọc tối thiểu 5–10 phút mỗi tối trước khi ngủ' },
      { id: 'w1-2', text: 'Chọn một cuốn sách dễ vào, đúng gu hiện tại' },
      { id: 'w1-3', text: 'Đặt sách ngay trên gối hoặc bàn thay vì điện thoại' },
    ],
  },
  {
    week: 'Tuần 02 · Ngày 8–14',
    phase: 'Duy trì & Tạo nhịp điệu',
    goal: 'Tận dụng vi thời gian',
    tasks: [
      { id: 'w2-1', text: 'Tăng thời lượng lên 15–20 phút đều đặn mỗi ngày' },
      { id: 'w2-2', text: 'Thử đọc ebook hoặc nghe sách nói lúc di chuyển' },
      { id: 'w2-3', text: 'Ghi chú lại ít nhất 1 câu tâm đắc bên lề trang sách' },
    ],
  },
  {
    week: 'Tuần 03 · Ngày 15–21',
    phase: 'Tăng tốc & Đọc sâu',
    goal: 'Biến thành nhu cầu tự nhiên',
    tasks: [
      { id: 'w3-1', text: 'Thực hành 30 phút đọc không xao nhãng cuối tuần' },
      { id: 'w3-2', text: 'Áp dụng SQ3R hoặc tóm tắt lại 3 ý chính sau khi đọc' },
      { id: 'w3-3', text: 'Chia sẻ cuốn sách tâm đắc với một người bạn' },
    ],
  },
];

export default function ReadingHabitsPage({ onNavigate }: ReadingHabitsPageProps) {
  // Interactive calculator state
  const [dailyMinutes, setDailyMinutes] = useState<number>(20);
  const [readingSpeed, setReadingSpeed] = useState<number>(1);

  // Interactive workbench tab
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('formats');

  // Quiz state
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<string[]>([]);
  const [quizResult, setQuizResult] = useState<ReaderType | null>(null);

  // 21-day interactive checklist persisted to localStorage
  const [checkedTasks, setCheckedTasks] = useState<string[]>([]);
  const [activeChapter, setActiveChapter] = useState<string>('chuong-01-trac-nghiem');

  // Interactive card expand states on click
  const [expandedFormat, setExpandedFormat] = useState<string | null>(null);
  const [expandedSlot, setExpandedSlot] = useState<string | null>(null);
  const [expandedMethod, setExpandedMethod] = useState<string | null>(null);

  // Page-wide mouse-click ink-ripple & sparkle bursts
  const [clickBursts, setClickBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const burstSeqRef = useRef(0);

  const spawnClickBurst = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const id = ++burstSeqRef.current;
    const x = e.clientX;
    const y = e.clientY;
    setClickBursts((prev) => [...prev.slice(-5), { id, x, y }]);
    window.setTimeout(() => {
      setClickBursts((prev) => prev.filter((b) => b.id !== id));
    }, 650);
  }, []);

  // Scroll-linked reading progress indicator across Chapters 01-04
  const editorialRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: editorialRef,
    offset: ['start 80px', 'end end'],
  });
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(HABIT_CHECKLIST_STORAGE_KEY);
      if (saved) setCheckedTasks(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const chapterIds = [
      'chuong-01-trac-nghiem',
      'chuong-02-hinh-thuc',
      'chuong-03-phuong-phap',
      'chuong-04-thuc-hanh',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveChapter(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35] }
    );
    chapterIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const totalRoadmapTasks = ROADMAP_WEEKS.reduce((acc, w) => acc + w.tasks.length, 0);

  const toggleRoadmapTask = (taskId: string, e?: React.MouseEvent<HTMLButtonElement>) => {
    const isCompleting = !checkedTasks.includes(taskId);
    if (isCompleting && !(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      const originX = e ? e.clientX / Math.max(1, window.innerWidth) : 0.5;
      const originY = e ? e.clientY / Math.max(1, window.innerHeight) : 0.5;
      const willFinishAll = checkedTasks.length + 1 === totalRoadmapTasks;
      confetti({
        particleCount: willFinishAll ? 75 : 16,
        spread: willFinishAll ? 85 : 50,
        startVelocity: willFinishAll ? 34 : 20,
        origin: { x: originX, y: originY },
        colors: ['#8C4328', '#FCEB93', '#D01C35', '#1C1917'],
        disableForReducedMotion: true,
      });
    }

    setCheckedTasks((prev) => {
      const next = prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId];
      try {
        localStorage.setItem(HABIT_CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const pagesPerDay = dailyMinutes * readingSpeed;
  const pagesPerYear = Math.round(pagesPerDay * 365);
  const booksPerYear = Math.max(1, Math.round(pagesPerYear / 250));

  const handleQuizAnswer = (type: string) => {
    const newAnswers = [...quizAnswers, type];
    if (quizStep < QUIZ_QUESTIONS.length - 1) {
      setQuizAnswers(newAnswers);
      setQuizStep(quizStep + 1);
    } else {
      const counts: Record<string, number> = {};
      newAnswers.forEach((a) => {
        counts[a] = (counts[a] || 0) + 1;
      });
      const winner = Object.keys(counts).reduce((a, b) => (counts[a] > counts[b] ? a : b)) as ReaderType;
      setQuizResult(winner);
      setDailyMinutes(READER_TYPES[winner].suggestedMinutes);
      confetti({
        particleCount: 48,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#8C4328', '#FCEB93', '#D01C35', '#1C1917'],
        disableForReducedMotion: true,
      });
    }
  };

  const resetQuiz = () => {
    setQuizStep(0);
    setQuizAnswers([]);
    setQuizResult(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        onPointerDown={spawnClickBurst}
        className="w-full bg-[#FBF9F5] text-[#1C1917] font-lora overflow-x-clip relative"
      >
        {/* PAGE-WIDE MOUSE CLICK INK-RIPPLE & SPARKLE LAYER */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
          {clickBursts.map((burst) => (
            <div
              key={burst.id}
              className="absolute"
              style={{ left: burst.x, top: burst.y }}
            >
              <motion.span
                initial={{ scale: 0.15, opacity: 0.85 }}
                animate={{ scale: 1.85, opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="block -ml-7 -mt-7 w-14 h-14 rounded-full border-2 border-[#8C4328]/70"
              />
              <motion.span
                initial={{ scale: 0.1, opacity: 0.7 }}
                animate={{ scale: 1.3, opacity: 0 }}
                transition={{ duration: 0.48, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                className="block -ml-5 -mt-5 w-10 h-10 rounded-full border border-[#FCEB93]"
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const dist = 34;
                return (
                  <motion.span
                    key={deg}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 0.95, rotate: deg }}
                    animate={{
                      x: Math.cos(rad) * dist,
                      y: Math.sin(rad) * dist,
                      scale: 0.25,
                      opacity: 0,
                      rotate: deg + 45,
                    }}
                    transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                    className="block absolute -left-1 -top-1 w-2 h-2 bg-[#D01C35]"
                    style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
                  />
                );
              })}
            </div>
          ))}
        </div>

        {/* 14-CARD 3D VORTEX SPIRAL HERO */}
        <ReadingVortexHero onJumpToSection={scrollToSection} />

        {/* EDITORIAL CHAPTERS CONTAINER */}
        <div ref={editorialRef} className="relative">
          {/* EDITORIAL CHAPTER NAVIGATION RAIL */}
          <nav
            aria-label="Điều hướng các chương thói quen đọc"
            className="sticky top-[72px] sm:top-20 z-30 bg-[#FBF9F5]/95 border-b border-[#1C1917]/15 relative"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4 overflow-x-auto">
              <div className="flex items-center gap-6 text-xs font-mono tracking-wider text-[#57534E] whitespace-nowrap h-full">
                {[
                  { id: 'chuong-01-trac-nghiem', label: '01 · Trắc nghiệm & Kỷ lục' },
                  { id: 'chuong-02-hinh-thuc', label: '02 · Hình thức & Nhịp điệu' },
                  { id: 'chuong-03-phuong-phap', label: '03 · Tâm lý & Phương pháp' },
                  { id: 'chuong-04-thuc-hanh', label: '04 · Lộ trình 21 ngày & Nhật ký' },
                ].map((ch) => {
                  const isActive = activeChapter === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => scrollToSection(ch.id)}
                      className={`h-full flex items-center border-b-2 transition-colors cursor-pointer shrink-0 ${
                        isActive
                          ? 'border-[#8C4328] text-[#1C1917] font-semibold'
                          : 'border-transparent hover:text-[#8C4328]'
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('genres')}
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono text-[#8C4328] hover:underline whitespace-nowrap shrink-0 cursor-pointer group"
              >
                <span>Khám phá 12 thể loại</span>
                <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>

            {/* Live scroll progress hairline */}
            <motion.div
              aria-hidden="true"
              className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#8C4328] origin-left pointer-events-none"
              style={{ scaleX: smoothScrollProgress }}
            />
          </nav>

      {/* ================================================================
          CHƯƠNG 01: TỔNG QUAN KHẢO SÁT, SỰ THẬT THÚ VỊ & TRẮC NGHIỆM
      ================================================================ */}
      <section
        id="chuong-01-trac-nghiem"
        className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-32"
      >
        <div className="mb-12">
          <SurveyDeductionBanner
            topicNumber="CHUYÊN ĐỀ 01"
            surveyQuestionSource="Biểu đồ 01 (Hình thức đọc) & Biểu đồ 05 (Điều cản đọc nhiều hơn)"
            surveyMetricHighlight="39,1% rào cản từ thiết bị số · 32,3% online vs 31,2% sách giấy"
            surveyQuote="Truyện online (32,3%) và sách giấy (31,2%) gần như ngang nhau (chỉ chênh 1,1%), cho thấy giới trẻ không bỏ sách giấy mà đọc song song nhiều hình thức. Ngược lại, dễ bị phân tâm bởi điện thoại là rào cản lớn nhất (24,1%), kết hợp với thích xem video hơn (15,0%) tạo thành nhóm lý do thiết bị số chiếm tới 39,1%, kế tiếp là thiếu thời gian (20,4%)."
            deducedComponentTitle="Rèn luyện thói quen đọc vi mô & vượt qua bẫy xao nhãng số"
            deducedComponentDescription="Để phá vỡ rào cản xao nhãng và áp lực thời gian, chuyên đề này tổng hợp 4 mảnh ghép thực hành: Trắc nghiệm 4 kiểu độc giả, Bảng đối chiếu hình thức & khung giờ vàng, Kỹ thuật đọc sâu SQ3R – Marginalia, cùng Lộ trình 21 ngày & Máy tính tiềm năng đọc."
            solutionTags={[
              'Trắc nghiệm 4 kiểu độc giả',
              'Đọc vi mô 15–20 phút',
              'Quy tắc 2 phút',
              'Nhật ký & Máy tính đọc sách',
            ]}
            variant="light"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* LEFT COLUMN (5 cols): Editorial Lead + 2x2 Architectural Facts Ledger */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8C4328] mb-3">
                Chương 01 · Chân dung người đọc
              </p>
              <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#1C1917] leading-tight text-balance">
                Nâng tầm văn hóa đọc bắt đầu từ sự thấu hiểu chính mình
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#57534E] leading-relaxed">
                Lời giải cho <strong className="text-[#1C1917]">24,1% bạn trẻ bị điện thoại làm xao nhãng</strong> và{' '}
                <strong className="text-[#1C1917]">20,4% cảm thấy thiếu thời gian</strong> không nằm ở việc ép bản thân đọc hàng giờ, mà ở cách chọn nhịp điệu phù hợp với cá tính đọc của riêng bạn.
              </p>
            </div>

            {/* 4 Key World Reading Facts in clean 2x2 hairline ledger */}
            <div className="border-t border-l border-[#1C1917]/15 grid grid-cols-2 bg-[#F5F1E8]/60">
              {[
                {
                  label: 'Thư viện lớn nhất',
                  value: '170 triệu',
                  unit: 'tài liệu',
                  note: 'Thư viện Quốc hội Mỹ lưu trữ kho tàng tri thức đồ sộ nhất.',
                },
                {
                  label: 'Tốc độ đọc kỷ lục',
                  value: '25.000',
                  unit: 'từ / phút',
                  note: 'Kỷ lục thế giới được ghi nhận bởi Howard Berg.',
                },
                {
                  label: 'Ấn phẩm phổ biến',
                  value: '5 tỷ',
                  unit: 'bản in',
                  note: 'Sách in vẫn là di sản văn hóa có sức sống bền bỉ nhất.',
                },
                {
                  label: 'Vốn từ vựng mới',
                  value: '1.000+',
                  unit: 'từ / năm',
                  note: 'Đọc đều đặn giúp làm giàu ngôn ngữ tự nhiên mỗi năm.',
                },
              ].map((fact, idx) => (
                <motion.div
                  key={fact.label}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="p-4 sm:p-5 border-r border-b border-[#1C1917]/15 flex flex-col justify-between transition-colors hover:bg-white/70"
                >
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#57534E]">
                    {fact.label}
                  </span>
                  <div className="my-2 font-playfair text-2xl font-bold text-[#8C4328] tabular-nums">
                    {fact.value}
                    <span className="block text-xs font-lora font-normal text-[#57534E] mt-0.5">
                      {fact.unit}
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] leading-relaxed">{fact.note}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN (7 cols): Interactive Reader Archetype Quiz */}
          <div className="lg:col-span-7 bg-white border border-[#1C1917]/15 p-6 sm:p-10 shadow-xs">
            {!quizResult ? (
              <div>
                <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#1C1917]/10 mb-6">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8C4328] block">
                      Trắc nghiệm tương tác
                    </span>
                    <h3 className="font-playfair text-2xl sm:text-3xl font-bold text-[#1C1917] mt-1">
                      Bạn thuộc kiểu độc giả nào?
                    </h3>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#57534E] shrink-0">
                    {String(quizStep + 1).padStart(2, '0')} / {String(QUIZ_QUESTIONS.length).padStart(2, '0')}
                  </span>
                </div>

                {/* Progress hairline */}
                <div className="w-full h-0.5 bg-[#1C1917]/10 mb-8 overflow-hidden">
                  <div
                    className="h-full bg-[#8C4328] transition-all duration-300"
                    style={{ width: `${((quizStep + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
                  />
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={quizStep}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <p className="font-playfair text-xl italic text-[#1C1917] mb-6">
                      “{QUIZ_QUESTIONS[quizStep].question}”
                    </p>

                    <div className="space-y-3">
                      {QUIZ_QUESTIONS[quizStep].options.map((opt, idx) => (
                        <motion.button
                          key={idx}
                          type="button"
                          whileHover={{ x: 3 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => handleQuizAnswer(opt.type)}
                          className="w-full p-4 border border-[#1C1917]/15 bg-[#FBF9F5] hover:bg-[#1C1917] hover:text-[#FBF9F5] hover:border-[#1C1917] transition-colors text-left flex items-center justify-between gap-4 group cursor-pointer"
                        >
                          <div className="flex items-baseline gap-3">
                            <span className="text-xs font-mono text-[#8C4328] group-hover:text-[#FCEB93]">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span className="text-sm sm:text-[15px] leading-snug">{opt.label}</span>
                          </div>
                          <ArrowRight
                            size={15}
                            className="shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                          />
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#1C1917]/15">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8C4328]">
                      Hồ sơ độc giả {READER_TYPES[quizResult].code} · {READER_TYPES[quizResult].english}
                    </span>
                    <h3 className="font-playfair text-3xl font-bold text-[#1C1917] mt-1">
                      {READER_TYPES[quizResult].title}
                    </h3>
                  </div>
                  <div className="w-12 h-12 bg-[#1C1917] text-[#FBF9F5] flex items-center justify-center shrink-0">
                    {(() => {
                      const Icon = READER_TYPES[quizResult].icon;
                      return <Icon size={22} />;
                    })()}
                  </div>
                </div>

                <p className="text-base text-[#3A3530] leading-relaxed">
                  {READER_TYPES[quizResult].desc}
                </p>

                <div className="p-5 bg-[#F5F1E8] border border-[#1C1917]/15 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#8C4328]">
                    <Lightbulb size={15} />
                    <span>Gợi ý thực hành dành riêng cho bạn</span>
                  </div>
                  <p className="text-sm text-[#1C1917] leading-relaxed">
                    {READER_TYPES[quizResult].advice}
                  </p>
                  <p className="text-xs font-mono text-[#57534E] pt-1">
                    Nhịp độ khuyến nghị: {READER_TYPES[quizResult].suggestedMinutes} phút/ngày (đã đồng bộ xuống Máy tính tiềm năng bên dưới).
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <button
                    type="button"
                    onClick={resetQuiz}
                    className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>Làm lại trắc nghiệm</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('chuong-04-thuc-hanh')}
                    className="px-5 py-2.5 bg-[#8C4328] hover:bg-[#73351E] text-white text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Xem tiềm năng {READER_TYPES[quizResult].suggestedMinutes} phút/ngày</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================
          CHƯƠNG 02: HÌNH THỨC ĐỌC, KHUNG GIỜ VÀNG & KHOA HỌC NÃO BỘ
      ================================================================ */}
      <section
        id="chuong-02-hinh-thuc"
        className="py-16 sm:py-24 bg-[#F2EDE4] border-y border-[#1C1917]/15 scroll-mt-32"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#1C1917]/15 mb-12">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8C4328] mb-2">
                Chương 02 · Nhịp điệu & Sinh học đọc sách
              </p>
              <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#1C1917] text-balance">
                Đọc ở đâu, bằng gì và điều gì diễn ra trong tâm trí?
              </h2>
            </div>

            {/* Interactive Segmented Control with Sliding Pill */}
            <div className="inline-flex p-1 bg-[#E7E0D3] border border-[#1C1917]/15 shrink-0 self-start md:self-auto">
              {(
                [
                  { id: 'formats', label: 'Hình thức đọc' },
                  { id: 'rhythm', label: 'Khung giờ vàng' },
                  { id: 'neuro', label: 'Khoa học não bộ' },
                ] as { id: WorkbenchTab; label: string }[]
              ).map((tab) => {
                const isTabActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3.5 py-2 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                      isTabActive ? 'text-[#FBF9F5]' : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {isTabActive && (
                      <motion.span
                        layoutId="habitsWorkbenchPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-[#1C1917]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'formats' && (
              <motion.div
                key="formats"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch"
              >
                <div className="lg:col-span-7 space-y-5">
                  <p className="text-base text-[#3A3530] leading-relaxed">
                    Giới trẻ Việt không từ bỏ sách giấy mà kết hợp linh hoạt đa phương tiện: sách giấy cho sự lắng đọng buổi tối, e-reader và sách nói cho những chặng di chuyển ban ngày (nhấp vào từng thẻ để xem mẹo áp dụng).
                  </p>

                  <div className="space-y-4">
                    {[
                      {
                        icon: BookOpen,
                        title: 'Sách giấy truyền thống',
                        stat: '62% ưa thích',
                        pct: 62,
                        photo: HABIT_PHOTOS.libraryStacks,
                        alt: 'Tranh anime không gian thư viện gỗ ngập nắng với chồng sách giấy',
                        desc: 'Cảm giác chạm lật xúc giác, ghi nhớ không gian trang tốt hơn và tách biệt hoàn toàn khỏi thông báo màn hình.',
                        tip: 'Mẹo áp dụng: Kẹp sẵn một cây bút chì mềm và tờ bookmark giấy vào sách trước khi đi ngủ.',
                      },
                      {
                        icon: Tablet,
                        title: 'Ebook & Máy đọc sách E-ink',
                        stat: '48% dùng song song',
                        pct: 48,
                        photo: HABIT_PHOTOS.commuteEreader,
                        alt: 'Tranh anime độc giả đọc máy đọc sách bên cửa sổ tàu điện lúc hoàng hôn',
                        desc: 'Mang theo hàng nghìn đầu sách trong túi áo, tra từ điển tức thì và điều chỉnh cỡ chữ dịu mắt.',
                        tip: 'Mẹo áp dụng: Bật chế độ không hiển thị phần trăm trang để giảm cảm giác vội vã khi đọc.',
                      },
                      {
                        icon: Headphones,
                        title: 'Audiobook & Podcast sách',
                        stat: '35% đang tăng nhanh',
                        pct: 35,
                        photo: HABIT_PHOTOS.headphonesWalk,
                        alt: 'Tranh anime bạn trẻ đeo tai nghe dạo bước dưới hàng cây nắng chiều',
                        desc: 'Biến thời gian chạy bộ, nấu ăn hoặc đi xe buýt thành những phút giây nạp tri thức bằng thính giác.',
                        tip: 'Mẹo áp dụng: Nghe ở tốc độ 1.15x–1.25x với sách kỹ năng hoặc tản văn, đặt hẹn giờ tắt 15 phút.',
                      },
                    ].map((fmt, idx) => {
                      const isOpen = expandedFormat === fmt.title;
                      return (
                        <motion.button
                          key={fmt.title}
                          type="button"
                          onClick={() => setExpandedFormat(isOpen ? null : fmt.title)}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.4, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.99 }}
                          aria-expanded={isOpen}
                          className={`w-full text-left group bg-[#FBF9F5] border p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-4 transition-all cursor-pointer hover:shadow-sm ${
                            isOpen ? 'border-[#8C4328] bg-white' : 'border-[#1C1917]/15'
                          }`}
                        >
                          <div className="w-full sm:w-28 aspect-[3/2] shrink-0 overflow-hidden bg-[#EFEAE1] border border-[#1C1917]/10">
                            <motion.img
                              src={fmt.photo}
                              alt={fmt.alt}
                              referrerPolicy="no-referrer"
                              animate={
                                isOpen
                                  ? { scale: 1.1, x: 0 }
                                  : { scale: [1.01, 1.07, 1.01], x: [0, idx % 2 === 0 ? 3 : -3, 0] }
                              }
                              transition={
                                isOpen
                                  ? { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                                  : { duration: 11 + idx * 2, repeat: Infinity, ease: 'easeInOut' }
                              }
                              className="w-full h-full object-cover will-change-transform"
                            />
                          </div>
                          <div className="flex-1 w-full space-y-2">
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-2.5">
                                <fmt.icon size={16} className="text-[#8C4328] shrink-0" />
                                <h3 className="font-playfair font-bold text-lg text-[#1C1917]">
                                  {fmt.title}
                                </h3>
                              </div>
                              <span className="text-xs font-mono tabular-nums text-[#8C4328] font-medium shrink-0">
                                {fmt.stat}
                              </span>
                            </div>
                            <div className="w-full h-1 bg-[#1C1917]/10 overflow-hidden">
                              <motion.div
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{ duration: 0.7, delay: 0.15 + idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                                className="h-full bg-[#8C4328] origin-left"
                                style={{ width: `${fmt.pct}%` }}
                              />
                            </div>
                            <p className="text-sm text-[#57534E] leading-relaxed">{fmt.desc}</p>
                            <AnimatePresence initial={false}>
                              {isOpen && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.22 }}
                                  className="overflow-hidden"
                                >
                                  <p className="mt-2 pt-2 border-t border-[#1C1917]/10 text-xs font-mono text-[#8C4328]">
                                    {fmt.tip}
                                  </p>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#1C1917] text-[#FBF9F5] flex flex-col justify-between overflow-hidden border border-[#1C1917] group">
                  <div className="aspect-[3/2] w-full overflow-hidden border-b border-[#FBF9F5]/15 bg-[#2A2422]">
                    <motion.img
                      src={HABIT_PHOTOS.bookBedside}
                      alt="Tranh anime cuốn sách mở đặt bên ánh đèn ngủ ấm áp đầu giường"
                      referrerPolicy="no-referrer"
                      animate={{ scale: [1.02, 1.09, 1.02], y: [0, -5, 0] }}
                      transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
                      whileHover={{ scale: 1.12 }}
                      className="w-full h-full object-cover will-change-transform"
                    />
                  </div>
                  <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#FCEB93]">
                        Ghi chép điền dã · Trải nghiệm xúc giác
                      </span>
                      <h3 className="font-playfair text-2xl sm:text-3xl font-bold mt-3 mb-4 leading-snug">
                        “Mùi hương của những trang sách cũ”
                      </h3>
                      <p className="text-sm text-[#FBF9F5]/80 italic leading-relaxed">
                        “Có những cảm xúc mà màn hình kính không thể thay thế: tiếng lật giòn của trang giấy trắng ngà, nét gạch chân bằng bút chì mềm và sự hiện diện tĩnh lặng của một cuốn sách trên bàn học.”
                      </p>
                    </div>

                    <div className="pt-6 mt-6 border-t border-[#FBF9F5]/15 space-y-2.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-mono uppercase tracking-wider text-[#FBF9F5]/70">
                          Yêu thích cảm giác sách giấy
                        </span>
                        <span className="text-3xl font-playfair font-bold text-[#FCEB93] tabular-nums">
                          78,4%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#FBF9F5]/15 overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full bg-[#FCEB93] origin-left"
                          style={{ width: '78.4%' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'rhythm' && (
              <motion.div
                key="rhythm"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
              >
                <div className="lg:col-span-7 space-y-4">
                  {[
                    {
                      tag: 'KHUNG GIỜ VÀNG · GOLDEN TIME',
                      time: '22:00 – 23:30 (Trước giờ ngủ)',
                      icon: Moon,
                      photo: HABIT_PHOTOS.nightLamp,
                      alt: 'Tranh anime độc giả đọc sách bên cửa sổ mưa dưới ánh đèn bàn ấm',
                      desc: 'Thay thế 20 phút lướt điện thoại bằng trang sách giấy giúp hạ nhịp tim, giảm ánh sáng xanh và đưa não bộ vào giấc ngủ sâu hơn.',
                      tip: 'Thiết lập: Đặt điện thoại sạc ở bàn ngoài từ 21:55, chỉ giữ đèn vàng bàn học.',
                    },
                    {
                      tag: 'KHOẢNG TRỐNG DI CHUYỂN · COMMUTE TIME',
                      time: '15–20 phút trên xe buýt / tàu điện',
                      icon: Bus,
                      photo: HABIT_PHOTOS.commuteEreader,
                      alt: 'Tranh anime đọc máy đọc sách trên chuyến tàu lúc hoàng hôn',
                      desc: 'Thời điểm lý tưởng cho ebook trên điện thoại hoặc audiobook — biến thời gian chờ đợi thành thói quen tích lũy hàng chục trang mỗi tuần.',
                      tip: 'Thiết lập: Tải sẵn chương sách offline để không mở mạng xã hội khi đang đi đường.',
                    },
                    {
                      tag: 'NGHI THỨC CUỐI TUẦN · WEEKEND RITUAL',
                      time: 'Sáng thứ Bảy & Chủ Nhật (1–2 giờ)',
                      icon: Coffee,
                      photo: HABIT_PHOTOS.coffeeNotebook,
                      alt: 'Tranh anime bàn gỗ quán cà phê sáng với sách mở và sổ tay ghi chú',
                      desc: 'Một tách cà phê sáng và phiên đọc sâu liên tục chiếm tới 60% tổng số trang đọc được trong cả tháng của nhiều bạn trẻ.',
                      tip: 'Thiết lập: Chọn bàn cạnh cửa sổ, mang theo sổ tay ghi 3 ý chính sau khi đọc xong.',
                    },
                  ].map((slot, idx) => {
                    const isOpen = expandedSlot === slot.tag;
                    return (
                      <motion.button
                        key={slot.tag}
                        type="button"
                        onClick={() => setExpandedSlot(isOpen ? null : slot.tag)}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: idx * 0.09, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        aria-expanded={isOpen}
                        className={`w-full text-left group bg-[#FBF9F5] border p-5 sm:p-6 flex flex-col sm:flex-row items-start gap-5 transition-all cursor-pointer hover:shadow-sm ${
                          isOpen ? 'border-[#8C4328] bg-white' : 'border-[#1C1917]/15'
                        }`}
                      >
                        <div className="w-full sm:w-40 aspect-[3/2] shrink-0 overflow-hidden bg-[#EFEAE1] border border-[#1C1917]/10">
                          <motion.img
                            src={slot.photo}
                            alt={slot.alt}
                            referrerPolicy="no-referrer"
                            animate={
                              isOpen
                                ? { scale: 1.1, y: 0 }
                                : { scale: [1.01, 1.07, 1.01], y: [0, -3, 0] }
                            }
                            transition={
                              isOpen
                                ? { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                                : { duration: 12 + idx * 2, repeat: Infinity, ease: 'easeInOut' }
                            }
                            className="w-full h-full object-cover will-change-transform"
                          />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-[11px] font-mono tracking-wider text-[#8C4328]">
                            <slot.icon size={13} />
                            <span>{slot.tag}</span>
                          </div>
                          <h3 className="font-playfair text-xl font-bold text-[#1C1917] mt-1">
                            {slot.time}
                          </h3>
                          <p className="text-sm text-[#57534E] mt-1.5 leading-relaxed">{slot.desc}</p>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.22 }}
                                className="overflow-hidden"
                              >
                                <p className="mt-2.5 pt-2 border-t border-[#1C1917]/10 text-xs font-mono text-[#8C4328]">
                                  {slot.tip}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="lg:col-span-5 bg-[#FBF9F5] border border-[#1C1917]/15 p-8 space-y-6">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8C4328]">
                      Nhịp điệu vi thời gian
                    </span>
                    <h3 className="font-playfair text-2xl font-bold text-[#1C1917] mt-1">
                      3 đặc điểm tần suất điển hình của người trẻ
                    </h3>
                  </div>

                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Đa số người trẻ duy trì thói quen đọc bền vững không nhờ 2–3 tiếng liên tục mỗi ngày, mà nhờ tận dụng những <strong className="text-[#1C1917]">“khoảng vi thời gian” (micro-moments)</strong> rải rác:
                  </p>

                  <div className="divide-y divide-[#1C1917]/10 border-t border-[#1C1917]/10">
                    {[
                      {
                        metric: '15–30 phút',
                        detail: 'Thời lượng đọc phổ biến nhất mỗi ngày để duy trì mạch liên tục.',
                      },
                      {
                        metric: '2–3 cuốn',
                        detail: 'Đọc song song theo tâm trạng: sách kỹ năng ban ngày, tiểu thuyết buổi tối.',
                      },
                      {
                        metric: '60% trang',
                        detail: 'Lượng đọc bứt tốc vào sáng cuối tuần và các kỳ nghỉ ngắn.',
                      },
                    ].map((row) => (
                      <div key={row.metric} className="py-4 flex items-baseline gap-4">
                        <span className="font-mono text-sm font-semibold text-[#8C4328] w-24 shrink-0 tabular-nums">
                          {row.metric}
                        </span>
                        <p className="text-sm text-[#3A3530] leading-relaxed">{row.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'neuro' && (
              <motion.div
                key="neuro"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
              >
                {/* Animated Bespoke Editorial SVG Vector Diagram */}
                <div className="lg:col-span-5 bg-[#1C1917] text-[#FBF9F5] p-8 flex flex-col justify-between min-h-[380px]">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[#FCEB93]">
                    <span>Thần kinh học & Đọc sâu</span>
                    <span>Độ trễ thư giãn: 06 phút</span>
                  </div>

                  <div className="my-6 flex items-center justify-center">
                    <svg viewBox="0 0 320 190" className="w-full max-w-[300px]" aria-hidden="true">
                      <motion.circle
                        cx="160"
                        cy="95"
                        r="76"
                        fill="none"
                        stroke="rgba(251,249,245,0.14)"
                        strokeWidth="1"
                        animate={{ scale: [1, 1.04, 1], opacity: [0.65, 1, 0.65] }}
                        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                        style={{ transformOrigin: '160px 95px' }}
                      />
                      <motion.circle
                        cx="160"
                        cy="95"
                        r="52"
                        fill="none"
                        stroke="rgba(252,235,147,0.35)"
                        strokeWidth="1"
                        strokeDasharray="3 4"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                        style={{ transformOrigin: '160px 95px' }}
                      />
                      <motion.path
                        d="M 28 115 Q 75 40, 125 95 T 220 95 T 292 65"
                        fill="none"
                        stroke="#B56D4F"
                        strokeWidth="2.5"
                        strokeDasharray="8 4"
                        animate={{ strokeDashoffset: [0, -48] }}
                        transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
                      />
                      <motion.path
                        d="M 28 128 Q 95 145, 160 95 T 292 85"
                        fill="none"
                        stroke="#FCEB93"
                        strokeWidth="1.5"
                        opacity="0.85"
                        initial={{ pathLength: 0.2, pathOffset: 0 }}
                        animate={{ pathLength: 1, pathOffset: [0, 0.15, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                      />
                      <motion.circle
                        cx="125"
                        cy="95"
                        r="4.5"
                        fill="#FCEB93"
                        animate={{ scale: [1, 1.55, 1], opacity: [0.85, 1, 0.85] }}
                        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                        style={{ transformOrigin: '125px 95px' }}
                      />
                      <motion.circle
                        cx="220"
                        cy="95"
                        r="4.5"
                        fill="#B56D4F"
                        animate={{ scale: [1, 1.55, 1], opacity: [0.85, 1, 0.85] }}
                        transition={{ duration: 2.4, delay: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                        style={{ transformOrigin: '220px 95px' }}
                      />
                      <text x="160" y="176" textAnchor="middle" fill="#8D8B86" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                        MẠNG LƯỚI SYNAPSE · GIẢM CORTISOL -68%
                      </text>
                    </svg>
                  </div>

                  <div>
                    <h3 className="font-playfair text-2xl font-bold">
                      Bộ não tái cấu trúc ra sao khi ta đọc sâu?
                    </h3>
                    <p className="text-xs text-[#FBF9F5]/70 mt-2 leading-relaxed">
                      Theo nghiên cứu của Đại học Sussex, đọc sách tĩnh lặng làm dịu nhịp tim và giãn cơ nhanh hơn cả nghe nhạc hay đi dạo.
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  {[
                    {
                      num: '01',
                      title: 'Tính dẻo thần kinh (Neuroplasticity)',
                      metric: 'Kết nối synapse mới',
                      desc: 'Theo dõi cốt truyện đa tầng và lập luận phức tạp buộc vỏ não tạo ra liên kết thần kinh mới, bảo vệ trí nhớ dài hạn.',
                    },
                    {
                      num: '02',
                      title: 'Giảm Stress tức thì sau 6 phút',
                      metric: 'Giảm tới 68% căng thẳng',
                      desc: 'Chỉ 6 phút đắm mình vào trang sách giúp mức độ căng thẳng giảm mạnh — hiệu quả hơn 68% so với thư giãn thụ động.',
                    },
                    {
                      num: '03',
                      title: 'Mở rộng năng lực thấu cảm',
                      metric: 'Theory of Mind',
                      desc: 'Sống qua góc nhìn của nhiều nhân vật văn học giúp tăng khả năng đọc hiểu cảm xúc và giao tiếp tinh tế ngoài đời thực.',
                    },
                  ].map((item) => (
                    <div
                      key={item.num}
                      className="bg-[#FBF9F5] border border-[#1C1917]/15 p-6 flex items-start gap-5"
                    >
                      <div className="text-2xl font-playfair font-bold text-[#8C4328] tabular-nums shrink-0">
                        {item.num}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="font-playfair text-xl font-bold text-[#1C1917]">
                            {item.title}
                          </h4>
                          <span className="text-xs font-mono text-[#8C4328]">{item.metric}</span>
                        </div>
                        <p className="text-sm text-[#57534E] mt-1.5 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* ================================================================
          CHƯƠNG 03: ĐỘNG LỰC VS RÀO CẢN & PHƯƠNG PHÁP ĐỌC HIỆU QUẢ
      ================================================================ */}
      <section
        id="chuong-03-phuong-phap"
        className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-32"
      >
        <div className="max-w-3xl mb-12">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8C4328] mb-2">
            Chương 03 · Tâm lý & Chiến lược đọc
          </p>
          <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#1C1917] text-balance">
            Vì sao mở trang sách — và làm sao để không bỏ dở?
          </h2>
        </div>

        {/* Contrast Ledger: Motivation vs Barriers */}
        <div className="grid grid-cols-1 md:grid-cols-2 border border-[#1C1917]/15 bg-white mb-16">
          {/* Motivation */}
          <div className="p-6 sm:p-10 border-b md:border-b-0 md:border-r border-[#1C1917]/15">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#1C1917]/10">
              <h3 className="font-playfair text-2xl font-bold text-[#1C1917]">
                Động lực thôi thúc mở sách
              </h3>
              <span className="text-xs font-mono text-[#8C4328]">4 nhóm chính</span>
            </div>

            <div className="space-y-6">
              {[
                { label: 'Chữa lành & Tái tạo tinh thần', pct: '74%', desc: 'Tìm bình yên và giải tỏa âu lo sau giờ học, giờ làm.' },
                { label: 'Nâng cao kỹ năng & Nghề nghiệp', pct: '65%', desc: 'Tài chính cá nhân, tư duy phản biện, giao tiếp và công nghệ.' },
                { label: 'Giải trí & Du ngoạn tưởng tượng', pct: '58%', desc: 'Đắm chìm vào vũ trụ kỳ ảo, trinh thám hoặc manga.' },
                { label: 'Cảm hứng từ cộng đồng & #BookTok', pct: '42%', desc: 'Lan tỏa từ câu lạc bộ sách sinh viên và bạn bè đồng điệu.' },
              ].map((m, idx) => (
                <div key={m.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h4 className="font-playfair font-bold text-base text-[#1C1917]">{m.label}</h4>
                    <span className="font-mono text-sm font-semibold text-[#8C4328] tabular-nums">
                      {m.pct}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-[#1C1917]/10 my-2 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.75, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full bg-[#8C4328] origin-left"
                      style={{ width: m.pct }}
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-[#57534E]">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Barriers */}
          <div className="p-6 sm:p-10 bg-[#FAF7F0]">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#1C1917]/10">
              <h3 className="font-playfair text-2xl font-bold text-[#1C1917]">
                Rào cản khiến bạn trẻ ít đọc
              </h3>
              <span className="text-xs font-mono text-[#57534E]">4 lực cản lớn</span>
            </div>

            <div className="space-y-6">
              {[
                { label: 'Quá bận rộn & Kiệt sức cuối ngày', pct: '71%', desc: 'Lịch học, deadline công việc dày khiến năng lượng cạn kiệt.' },
                { label: 'Cám dỗ Dopamine từ Video ngắn', pct: '63%', desc: 'Reels, TikTok và Shorts mang lại kích thích tức thì hơn chữ in.' },
                { label: 'Choáng ngợp khi chọn cuốn đầu tiên', pct: '45%', desc: 'Từng chọn nhầm sách quá hàn lâm gây nản lòng sớm.' },
                { label: 'Mỏi mắt & Cảm giác “khó vào”', pct: '38%', desc: 'Thiếu góc yên tĩnh, dễ buồn ngủ chỉ sau 5–10 trang đầu.' },
              ].map((b, idx) => (
                <div key={b.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h4 className="font-playfair font-bold text-base text-[#1C1917]">{b.label}</h4>
                    <span className="font-mono text-sm font-semibold text-[#57534E] tabular-nums">
                      {b.pct}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-[#1C1917]/10 my-2 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.75, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full bg-[#57534E] origin-left"
                      style={{ width: b.pct }}
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-[#57534E]">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3 Core Reading Methods + 2 Execution Rules */}
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#8C4328]">
                Kỹ năng đọc sâu
              </span>
              <h3 className="font-playfair text-2xl sm:text-3xl font-bold text-[#1C1917] mt-1">
                Ba phương pháp giúp đọc ít mà nhớ lâu
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                index: '01',
                title: 'Phương pháp SQ3R',
                tag: 'Survey · Question · Read · Recite · Review',
                desc: 'Lướt mục lục trước khi đọc, đặt 2–3 câu hỏi kỳ vọng, đọc tìm ý trả lời rồi tự nhắc lại bằng ngôn từ của chính mình.',
                practice: 'Thử 30 giây: Mở mục lục chương tiếp theo và viết ra 1 câu hỏi bạn muốn cuốn sách trả lời.',
              },
              {
                index: '02',
                title: 'Active Reading',
                tag: 'Đọc chủ động',
                desc: 'Luôn cầm bút trên tay để gạch chân ý khóa, nối ý giữa các chương và liên hệ trực tiếp với trải nghiệm cá nhân.',
                practice: 'Thử 30 giây: Gạch dưới đúng 1 câu đắt giá nhất trong 2 trang vừa đọc và đánh dấu sao ở lề.',
              },
              {
                index: '03',
                title: 'Marginalia',
                tag: 'Đối thoại bên lề',
                desc: 'Viết suy nghĩ ngắn ngay bên lề trang sách. Cách này biến mỗi cuốn sách thành bản đồ tư duy mang dấu ấn riêng của bạn.',
                practice: 'Thử 30 giây: Viết 3–5 từ phản hồi ("Đồng ý vì...", "Hỏi lại?") ngay cạnh đoạn văn tâm đắc.',
              },
            ].map((method, idx) => {
              const isOpen = expandedMethod === method.index;
              return (
                <motion.button
                  key={method.index}
                  type="button"
                  onClick={() => setExpandedMethod(isOpen ? null : method.index)}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.48, delay: idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.985 }}
                  aria-expanded={isOpen}
                  className={`w-full text-left bg-white border p-7 flex flex-col justify-between transition-all cursor-pointer hover:shadow-md ${
                    isOpen ? 'border-[#8C4328] ring-1 ring-[#8C4328]/20' : 'border-[#1C1917]/15'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="font-mono text-xs text-[#8C4328] tracking-widest">
                        PHƯƠNG PHÁP {method.index}
                      </span>
                      <span className="text-[11px] font-mono text-[#57534E]">
                        {isOpen ? 'Thu gọn' : 'Nhấp thực hành'}
                      </span>
                    </div>
                    <h4 className="font-playfair text-2xl font-bold text-[#1C1917] mb-2">
                      {method.title}
                    </h4>
                    <p className="text-xs font-mono text-[#57534E] mb-4">{method.tag}</p>
                    <p className="text-sm text-[#3A3530] leading-relaxed">{method.desc}</p>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.24 }}
                          className="overflow-hidden"
                        >
                          <p className="mt-4 pt-3 border-t border-[#1C1917]/10 text-xs font-mono text-[#8C4328] leading-relaxed">
                            {method.practice}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* 2-Minute Rule & Environment Strip with Anime Editorial Plates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="group bg-[#1C1917] text-[#FBF9F5] border border-[#1C1917] grid grid-cols-1 sm:grid-cols-12 overflow-hidden"
            >
              <div className="sm:col-span-5 aspect-[3/2] sm:aspect-auto overflow-hidden bg-[#2A2422]">
                <motion.img
                  src={HABIT_PHOTOS.libraryStacks}
                  alt="Tranh anime chồng sách xếp ngay ngắn dưới ánh nắng chiều trong thư viện"
                  referrerPolicy="no-referrer"
                  animate={{ scale: [1.02, 1.09, 1.02], x: [-3, 3, -3] }}
                  transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
                  whileHover={{ scale: 1.12 }}
                  className="w-full h-full object-cover will-change-transform"
                />
              </div>
              <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-center">
                <div className="flex items-center gap-2.5 mb-3 text-[#FCEB93]">
                  <Zap size={18} />
                  <h4 className="font-playfair text-xl font-bold">Quy tắc 2 phút khởi động</h4>
                </div>
                <p className="text-sm text-[#FBF9F5]/80 leading-relaxed">
                  Đừng tự gây áp lực phải đọc 50 trang mỗi tối. Hãy cam kết <strong className="text-[#FBF9F5]">mở sách ra và đọc đúng 1 trang</strong> trong 2 phút. Khi vượt qua điểm ma sát ban đầu, lực quán tính tự nhiên sẽ dẫn bạn đi xa hơn.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="group bg-[#F2EDE4] border border-[#1C1917]/15 text-[#1C1917] grid grid-cols-1 sm:grid-cols-12 overflow-hidden"
            >
              <div className="sm:col-span-5 aspect-[3/2] sm:aspect-auto overflow-hidden bg-[#E7E0D3]">
                <motion.img
                  src={HABIT_PHOTOS.headphonesWalk}
                  alt="Tranh anime người trẻ nghe sách nói và mang theo sách giấy ngoài trời"
                  referrerPolicy="no-referrer"
                  animate={{ scale: [1.02, 1.09, 1.02], x: [3, -3, 3] }}
                  transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
                  whileHover={{ scale: 1.12 }}
                  className="w-full h-full object-cover will-change-transform"
                />
              </div>
              <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-center">
                <div className="flex items-center gap-2.5 mb-3 text-[#8C4328]">
                  <Coffee size={18} />
                  <h4 className="font-playfair text-xl font-bold">Kiến tạo không gian gợi nhắc</h4>
                </div>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  Môi trường định hình hành vi: đặt cuốn sách đang đọc dở ngay trên gối hoặc cạnh ly trà buổi sáng, còn chiếc điện thoại ở bàn ngoài. Ánh đèn vàng ấm là tín hiệu tự nhiên để não chuyển sang chế độ đọc.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ================================================================
          CHƯƠNG 04: LỘ TRÌNH 21 NGÀY, MÁY TÍNH TIỀM NĂNG & NHẬT KÝ
      ================================================================ */}
      <section
        id="chuong-04-thuc-hanh"
        className="py-16 sm:py-24 bg-[#F2EDE4] border-t border-[#1C1917]/15 scroll-mt-32"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Interactive 21-Day Habit Tracker */}
          <div className="bg-white border border-[#1C1917]/15 p-6 sm:p-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#1C1917]/15 mb-8">
              <div>
                <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#8C4328] block mb-1.5">
                  Chương 04 · Thực hành bền bỉ
                </span>
                <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#1C1917]">
                  Lộ trình 21 ngày hình thành thói quen
                </h2>
                <p className="text-sm text-[#57534E] mt-2 max-w-2xl">
                  Nhấp đánh dấu vào từng nhiệm vụ bạn đã hoàn thành để theo dõi hành trình 3 tuần (tiến độ tự động lưu trên thiết bị).
                </p>
              </div>

              <div className="text-left md:text-right shrink-0 min-w-[160px]">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#57534E] block">
                  Tiến độ 21 ngày
                </span>
                <span className="font-playfair text-3xl font-bold text-[#8C4328] tabular-nums">
                  {checkedTasks.length} / {totalRoadmapTasks}
                </span>
                <div className="w-full h-1 bg-[#1C1917]/10 mt-2 overflow-hidden">
                  <div
                    className="h-full bg-[#8C4328] transition-all duration-300"
                    style={{ width: `${(checkedTasks.length / totalRoadmapTasks) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {ROADMAP_WEEKS.map((weekBlock, wIdx) => (
                <motion.div
                  key={weekBlock.week}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: wIdx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className="bg-[#FBF9F5] border border-[#1C1917]/15 p-6 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#8C4328]">
                      {weekBlock.week}
                    </span>
                    <h3 className="font-playfair text-xl font-bold text-[#1C1917] mt-1">
                      {weekBlock.phase}
                    </h3>
                    <p className="text-xs font-mono text-[#57534E] mt-1 mb-5">
                      Mục tiêu: {weekBlock.goal}
                    </p>

                    <div className="space-y-3">
                      {weekBlock.tasks.map((task) => {
                        const done = checkedTasks.includes(task.id);
                        return (
                          <motion.button
                            key={task.id}
                            type="button"
                            whileTap={{ scale: 0.985 }}
                            onClick={(e) => toggleRoadmapTask(task.id, e)}
                            className={`w-full text-left flex items-start gap-3 p-3 border transition-colors cursor-pointer ${
                              done
                                ? 'bg-[#1C1917] text-[#FBF9F5] border-[#1C1917]'
                                : 'bg-white text-[#3A3530] border-[#1C1917]/15 hover:border-[#8C4328]'
                            }`}
                          >
                            <motion.span
                              animate={done ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                              transition={{ duration: 0.25 }}
                              className={`w-4 h-4 mt-0.5 border flex items-center justify-center shrink-0 ${
                                done
                                  ? 'bg-[#FCEB93] border-[#FCEB93] text-[#1C1917]'
                                  : 'border-[#1C1917]/35'
                              }`}
                            >
                              {done && <Check size={12} strokeWidth={3} />}
                            </motion.span>
                            <span className={`text-xs sm:text-sm leading-snug ${done ? 'line-through opacity-85' : ''}`}>
                              {task.text}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <AnimatePresence>
              {checkedTasks.length === totalRoadmapTasks && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-6 p-4 bg-[#1C1917] text-[#FCEB93] text-center text-xs sm:text-sm font-mono tracking-wider"
                >
                  Chúc mừng bạn đã hoàn thành trọn vẹn 9/9 cột mốc của Lộ trình 21 ngày đọc sách!
                </motion.div>
              )}
            </AnimatePresence>

            {/* Editorial Pull Quote */}
            <div className="mt-10 pt-8 border-t border-[#1C1917]/15 text-center max-w-3xl mx-auto">
              <p className="font-playfair text-xl sm:text-2xl italic text-[#1C1917] leading-relaxed">
                “Thói quen giống như một sợi dây thừng. Chúng ta bện một sợi mỗi ngày và cuối cùng không gì có thể bẻ gãy nó.”
              </p>
              <span className="block mt-3 text-xs font-mono uppercase tracking-[0.2em] text-[#8C4328]">
                — Horace Mann
              </span>
            </div>
          </div>

          {/* Dual Practice Studio: Reading Calculator + Reading Journal */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left 6 cols: Reading Potential Calculator */}
            <div className="lg:col-span-6 bg-white border border-[#1C1917]/15 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8C4328] block mb-2">
                  Dự báo tích lũy
                </span>
                <h3 className="font-playfair text-2xl font-bold text-[#1C1917]">
                  Máy Tính Tiềm Năng Đọc Sách
                </h3>
                <p className="text-xs text-[#57534E] mt-1.5 mb-6">
                  Xem sức mạnh cộng dồn của 15–30 phút đọc mỗi ngày trong suốt một năm.
                </p>

                <div className="space-y-6">
                  <div>
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-sm font-semibold text-[#1C1917]">
                        Thời gian rảnh mỗi ngày
                      </span>
                      <span className="font-mono text-lg font-bold text-[#8C4328] tabular-nums">
                        {dailyMinutes} phút
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={5}
                      value={dailyMinutes}
                      onChange={(e) => setDailyMinutes(Number(e.target.value))}
                      className="w-full accent-[#8C4328] cursor-pointer"
                    />
                    <div className="flex flex-wrap gap-2 mt-3">
                      {[10, 15, 20, 30, 45].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDailyMinutes(preset)}
                          className={`px-3 py-1 text-xs font-mono border transition-colors cursor-pointer tabular-nums ${
                            dailyMinutes === preset
                              ? 'bg-[#1C1917] text-[#FBF9F5] border-[#1C1917]'
                              : 'bg-[#FBF9F5] text-[#57534E] border-[#1C1917]/20 hover:border-[#1C1917]'
                          }`}
                        >
                          {preset}p
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-[#1C1917] mb-2">
                      Nhịp độ đọc của bạn
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: 0.7, label: 'Thư thả' },
                        { val: 1, label: '1 trang/phút' },
                        { val: 1.4, label: 'Đọc nhanh' },
                      ].map((sp) => (
                        <button
                          key={sp.val}
                          type="button"
                          onClick={() => setReadingSpeed(sp.val)}
                          className={`py-2 px-3 text-xs border transition-colors cursor-pointer ${
                            readingSpeed === sp.val
                              ? 'bg-[#8C4328] text-white border-[#8C4328]'
                              : 'bg-[#FBF9F5] text-[#3A3530] border-[#1C1917]/15 hover:border-[#8C4328]'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Result Box */}
              <div className="mt-8 bg-[#1C1917] text-[#FBF9F5] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#FCEB93] block">
                    Kết quả dự kiến / 1 năm
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <motion.span
                      key={booksPerYear}
                      initial={{ opacity: 0.4, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="font-playfair text-4xl sm:text-5xl font-bold tabular-nums inline-block"
                    >
                      ~{booksPerYear}
                    </motion.span>
                    <span className="text-sm text-[#FBF9F5]/80">cuốn sách</span>
                  </div>
                  <p className="text-xs text-[#FBF9F5]/70 mt-1 tabular-nums">
                    Tương đương {pagesPerYear.toLocaleString('vi-VN')} trang sách mỗi năm.
                  </p>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('genres')}
                    className="px-4 py-2.5 bg-[#FCEB93] text-[#1C1917] hover:bg-[#f7df6e] text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Chọn thể loại</span>
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('library')}
                    className="px-4 py-2 border border-[#FBF9F5]/30 text-[#FBF9F5] hover:bg-[#FBF9F5]/10 text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Đến Thư viện</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right 6 cols: Embedded Monthly Reading Journal */}
            <div className="lg:col-span-6">
              <ReadingJournal embedded />
            </div>
          </div>
        </div>
      </section>
        </div>
      </div>
    </MotionConfig>
  );
}
