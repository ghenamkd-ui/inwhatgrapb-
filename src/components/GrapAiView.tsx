import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Bot,
  Camera,
  Check,
  Film,
  Flame,
  Gamepad2,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Minus,
  Newspaper,
  Palette,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { apiRequest } from '../utils/api';

type HelpTab = 'chat' | 'guide' | 'compare';

export type NavDestination =
  | 'feed'
  | 'reels'
  | 'chats'
  | 'studio'
  | 'oman-news'
  | 'games'
  | 'challenges'
  | 'profile';

interface GrapAiViewProps {
  onNavigateTab: (tab: NavDestination) => void;
}

interface AiChatTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const STARTER_QUESTIONS = [
  'كيف أستخدم التطبيق وما هي أهم أقسامه؟',
  'ما الفرق بين inwhatgrap وإنستغرام وواتساب وسناب شات؟',
  'كيف يعمل نظام ستريك سناب شات وكيف أزيده؟',
  'كيف أصمم فيديو أو عرض تقديمي في استوديو التصاميم؟',
  'كيف أنشئ تحدياً وأختار الفائز؟',
  'كيف أحفظ نسخة احتياطية من حسابي وأستعيدها؟',
];

const APP_GUIDE_ITEMS: Array<{
  title: string;
  tab: NavDestination;
  summary: string;
  howTo: string;
  icon: React.ReactNode;
}> = [
  {
    title: 'الرئيسية والقصص (Feed & Stories)',
    tab: 'feed',
    summary: 'منشورات بصور وفيديو وبطاقات نصية، إعجاب وتعليقات وحفظ، مع قصص 24 ساعة.',
    howTo: 'اضغط «إنشاء» في الأعلى لنشر منشور أو قصة جديدة، واضغط على أي صورة للتكبير.',
    icon: <LayoutGrid className="w-5 h-5 text-emerald-600" />,
  },
  {
    title: 'الريلز التفاعلي (Reels)',
    tab: 'reels',
    summary: 'تصفح مقاطع الريلز بتقليب عمودي مثل إنستغرام مع التكبير ووضع ملء الشاشة.',
    howTo: 'مرّر للأعلى والأسفل للتنقل بين المقاطع، واستخدم أزرار التكبير وملء الشاشة.',
    icon: <Film className="w-5 h-5 text-rose-600" />,
  },
  {
    title: 'الدردشة والمكالمات المجانية',
    tab: 'chats',
    summary: 'محادثات خاصة وقروبات جماعية، رسائل صوتية وصور، ومكالمات صوت وفيديو فورية.',
    howTo: 'اختر صديقاً أو أنشئ قروباً، واضغط زر اتصال أو فيديو لبدء مكالمة مباشرة.',
    icon: <MessageCircle className="w-5 h-5 text-emerald-600" />,
  },
  {
    title: 'كاميرا الستريك (Snap Streaks)',
    tab: 'chats',
    summary: 'التقط صوراً يومية مع صديقك لرفع عداد الستريك المشترك ونقاط السناب الخاصة بك.',
    howTo: 'من داخل أي محادثة اضغط زر «ستريك» البرتقالي، صوّر أو اختر صورة وأرسلها (+1).',
    icon: <Flame className="w-5 h-5 text-amber-500" />,
  },
  {
    title: 'استوديو التصاميم (مثل كانفا)',
    tab: 'studio',
    summary: 'تصميم صور وبوسترات، مقاطع فيديو متحركة، وعروض تقديمية متعددة الشرائح حتى 20 شريحة يدوياً أو بالذكاء الاصطناعي.',
    howTo: 'اختر «عرض تقديمي» لتوليد حتى 20 شريحة بالـ AI فوراً، أو عدّل القوالب، ثم نزّل PDF أو Word أو PNG أو انشر في التطبيق.',
    icon: <Palette className="w-5 h-5 text-sky-600" />,
  },
  {
    title: 'التحديات واختيار الفائزين',
    tab: 'challenges',
    summary: 'تحديات أسبوعية يطلقها المدير بجوائز ومكافآت مع تصويت ومشاركات الأعضاء.',
    howTo: 'ادخل أي تحدٍ مفتوح وأرسل مشاركتك؛ وعند الإغلاق يعتمد المدير الفائز ويعلنه للجميع.',
    icon: <Trophy className="w-5 h-5 text-amber-500" />,
  },
  {
    title: 'ساحة الشطرنج 1v1 والمسابقات',
    tab: 'games',
    summary: 'مخصصة للعبة الشطرنج الفردي 1v1 (ضد الذكاء الاصطناعي أو صديق أو أونلاين) مع مسابقات المراكز الثلاثة الأولى وتحديات الشطرنج.',
    howTo: 'العب فوراً أو أنشئ غرفة 1v1 أو شارك في مسابقات المراكز الأولى وتحديات الشطرنج لرفع نقاطك في الصدارة.',
    icon: <Gamepad2 className="w-5 h-5 text-emerald-600" />,
  },
  {
    title: 'بوابة أخبار سلطنة عُمان (Oman News)',
    tab: 'oman-news',
    summary: 'متابعة مباشرة ومحدثة لأخبار الإجازات الرسمية والاقتصادية والاجتماعية والثقافية والسياسية والرياضية في سلطنة عُمان.',
    howTo: 'تصفح حسب التصنيف أو ابحث عن أي موضوع عُماني، واطّلع على المصادر الموثقة أو شارك الخبر في الرئيسية.',
    icon: <Newspaper className="w-5 h-5 text-rose-600" />,
  },
  {
    title: 'الحساب، الأمان، والإبلاغ للمدير',
    tab: 'profile',
    summary: 'يظهر تاريخ إنشاء الحساب لكل زائر، مع إمكانية الإبلاغ أو طلب حظر أي حساب مزعج مع السبب ليصل فوراً لمدير التطبيق، وحفظ نسخة احتياطية.',
    howTo: 'افتح ملف أي عضو لرؤية تاريخ إنشائه أو اضغط «إبلاغ / حظر» لإرسال السبب للمدير، ومن «حسابي» يمكنك حفظ نسخة حسابك.',
    icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
  },
];

const COMPARISON_ROWS: Array<{
  feature: string;
  inwhatgrap: boolean | string;
  instagram: boolean | string;
  whatsapp: boolean | string;
  snapchat: boolean | string;
  canva: boolean | string;
}> = [
  {
    feature: 'منشورات، ريلز بتقليب عمودي، وقصص 24س',
    inwhatgrap: true,
    instagram: true,
    whatsapp: 'قصص فقط',
    snapchat: 'قصص وسبوتلايت',
    canva: false,
  },
  {
    feature: 'دردشات فورية وقروبات ومكالمات صوت/فيديو',
    inwhatgrap: true,
    instagram: true,
    whatsapp: true,
    snapchat: true,
    canva: false,
  },
  {
    feature: 'نظام ستريك يومي وكاميرا سناب مباشرة',
    inwhatgrap: true,
    instagram: false,
    whatsapp: false,
    snapchat: true,
    canva: false,
  },
  {
    feature: 'استوديو تصاميم (صور + فيديو + عروض تقديمية)',
    inwhatgrap: true,
    instagram: false,
    whatsapp: false,
    snapchat: false,
    canva: true,
  },
  {
    feature: 'التحديات المجتمعية وإعلان الفائزين',
    inwhatgrap: true,
    instagram: false,
    whatsapp: false,
    snapchat: false,
    canva: false,
  },
  {
    feature: 'ساحة الشطرنج 1v1 ومسابقات المراكز الأولى',
    inwhatgrap: true,
    instagram: false,
    whatsapp: false,
    snapchat: 'محدود',
    canva: false,
  },
  {
    feature: 'حفظ نسخة فردية للحساب واستعادتها بملف',
    inwhatgrap: true,
    instagram: false,
    whatsapp: 'دردشات فقط',
    snapchat: false,
    canva: false,
  },
  {
    feature: 'عروض تقديمية بالـ AI حتى 20 شريحة وتصدير PDF/Word',
    inwhatgrap: true,
    instagram: false,
    whatsapp: false,
    snapchat: false,
    canva: true,
  },
  {
    feature: 'مساعد Grap AI ذكي مدمج عن التطبيق',
    inwhatgrap: true,
    instagram: 'محدود',
    whatsapp: 'محدود',
    snapchat: true,
    canva: true,
  },
];

function renderCell(val: boolean | string) {
  if (val === true) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        <Check className="w-4 h-4" />
      </span>
    );
  }
  if (val === false) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400">
        <Minus className="w-3.5 h-3.5" />
      </span>
    );
  }
  return <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">{val}</span>;
}

export const GrapAiView: React.FC<GrapAiViewProps> = ({ onNavigateTab }) => {
  const [subTab, setSubTab] = useState<HelpTab>('chat');
  const [messages, setMessages] = useState<AiChatTurn[]>([
    {
      id: 'welcome_1',
      role: 'model',
      text: 'أهلاً بك في Grap AI! أنا مساعدك الشخصي داخل تطبيق inwhatgrap. اسألني عن أي ميزة في التطبيق، أو اطلب شرحاً لخطوة معينة، أو مقارنة بين inwhatgrap والتطبيقات الأخرى.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const askGrapAi = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || loading) return;

    setSubTab('chat');
    setError(null);

    const userTurn: AiChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: q,
    };
    const nextMessages = [...messages, userTurn];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome_1')
        .slice(0, -1)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await apiRequest<{ reply: string }>('/api/grap-ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: q,
          history: historyPayload,
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: res.reply,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر الاتصال بخدمة Grap AI حالياً.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askGrapAi(input);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Section Tabs */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold">Grap AI · مساعد التطبيق</h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              يدلك على كل ميزات inwhatgrap، يشرح المقارنة بالتطبيقات الأخرى، ويجيب على أسئلتك
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-zinc-800 rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('chat')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
              subTab === 'chat'
                ? 'bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>اسأل Grap AI</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('guide')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
              subTab === 'guide'
                ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>دليل التطبيق</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('compare')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
              subTab === 'compare'
                ? 'bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>المقارنة</span>
          </button>
        </div>
      </section>

      {/* SubTab 1: Live AI Chat */}
      {subTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Quick Questions Sidebar */}
          <aside className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-5 space-y-3">
            <h2 className="text-xs font-bold text-slate-500 dark:text-zinc-400">
              أسئلة سريعة شائعة
            </h2>
            <div className="space-y-2">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => askGrapAi(q)}
                  className="w-full min-h-[42px] p-3 rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-emerald-500 text-right text-xs font-medium leading-relaxed transition disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSubTab('guide')}
                className="text-emerald-600 font-semibold hover:underline"
              >
                تصفح دليل الأقسام
              </button>
              <button
                type="button"
                onClick={() => setSubTab('compare')}
                className="text-amber-600 font-semibold hover:underline"
              >
                جدول المقارنة
              </button>
            </div>
          </aside>

          {/* Chat Thread */}
          <section className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl overflow-hidden flex flex-col h-[560px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-2.5 ${
                    m.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      m.role === 'user'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <UserCheck className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                  </div>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-emerald-600 text-white rounded-tl-sm'
                        : 'bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-100 rounded-tr-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Grap AI يكتب الإجابة...</span>
                </div>
              )}

              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                  <p>{error}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSubTab('guide')}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-800 font-semibold"
                    >
                      عرض دليل التطبيق الآن
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubTab('compare')}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-800 font-semibold"
                    >
                      عرض المقارنة بالتطبيقات
                    </button>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3.5 border-t border-slate-200 dark:border-zinc-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="اسأل Grap AI أي سؤال عن التطبيق أو مميزاته..."
                className="flex-1 h-11 px-4 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>إرسال</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* SubTab 2: Interactive App Guide */}
      {subTab === 'guide' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {APP_GUIDE_ITEMS.map((item) => (
            <article
              key={item.title}
              className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <h2 className="text-sm font-bold">{item.title}</h2>
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {item.summary}
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 leading-relaxed">
                  طريقة الاستخدام: {item.howTo}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <span>انتقل إلى القسم</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => askGrapAi(`اشرح لي بالتفصيل كيف أستخدم ميزة: ${item.title}`)}
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-zinc-800"
                >
                  اسأل Grap AI
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* SubTab 3: Comparison Matrix */}
      {subTab === 'compare' && (
        <section className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">مقارنة inwhatgrap بالتطبيقات الأخرى</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                يجمع inwhatgrap تجربة التواصل الاجتماعي، الدردشة والمكالمات، الستريك، التحديات، واستوديو التصاميم في تطبيق واحد.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                askGrapAi('لخّص لي لماذا يُعتبر inwhatgrap بديلاً شاملاً يغني عن تعدد التطبيقات؟')
              }
              className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Camera className="w-4 h-4 hidden" />
              <Sparkles className="w-4 h-4" />
              <span>تحليل ذكي للمقارنة</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="py-3.5 px-4 font-bold">الميزة</th>
                  <th className="py-3.5 px-3 text-center font-bold text-emerald-700 dark:text-emerald-400">
                    inwhatgrap
                  </th>
                  <th className="py-3.5 px-3 text-center font-semibold text-slate-600 dark:text-zinc-400">
                    إنستغرام
                  </th>
                  <th className="py-3.5 px-3 text-center font-semibold text-slate-600 dark:text-zinc-400">
                    واتساب
                  </th>
                  <th className="py-3.5 px-3 text-center font-semibold text-slate-600 dark:text-zinc-400">
                    سناب شات
                  </th>
                  <th className="py-3.5 px-3 text-center font-semibold text-slate-600 dark:text-zinc-400">
                    كانفا
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.feature}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/30 transition"
                  >
                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-zinc-200">
                      {row.feature}
                    </td>
                    <td className="py-3.5 px-3 text-center bg-emerald-50/40 dark:bg-emerald-950/15">
                      {renderCell(row.inwhatgrap)}
                    </td>
                    <td className="py-3.5 px-3 text-center">{renderCell(row.instagram)}</td>
                    <td className="py-3.5 px-3 text-center">{renderCell(row.whatsapp)}</td>
                    <td className="py-3.5 px-3 text-center">{renderCell(row.snapchat)}</td>
                    <td className="py-3.5 px-3 text-center">{renderCell(row.canva)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
