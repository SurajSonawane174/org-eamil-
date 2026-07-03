import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Mail,
  Hash,
  Building2,
  TrendingUp,
  Waves,
  Layers,
  Inbox,
  Clock,
  X,
  Plus,
  UploadCloud,
  FileText,
  Loader2,
  FileCheck
} from "lucide-react";

/* ------------------------------------------------------------------ *
 * Palette — Orange swapped for Red
 * ------------------------------------------------------------------ */
const C = {
  pageFrom: "#CFE0FB",
  pageTo: "#E2D9F8",
  panel: "#F2F4FC",
  card: "#FFFFFF",
  primary: "#6C63FF",
  primaryDark: "#5B52E8",
  primaryLight: "#E4E1FC",
  secondary: "#EF4444", // Red-500
  secondaryLight: "#FEE2E2", // Red-100
  secondaryDark: "#DC2626", // Red-600
  ink: "#2E2F45",
  muted: "#8B8FA6",
  border: "#EEF0F8",
};

/* ------------------------------------------------------------------ *
 * Mock Data Generators
 * ------------------------------------------------------------------ */
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateDailyData(days = 90) {
  const rnd = seededRandom(7);
  const today = new Date("2026-07-03");
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const idx = days - 1 - i;
    const tickers = Math.max(2, Math.round(15 + 8 * Math.sin(idx / 5) + rnd() * 7));
    const companies = Math.max(2, Math.round(12 + 7 * Math.sin(idx / 4 + 1) + rnd() * 6));
    out.push({ date: d.toISOString().slice(0, 10), tickers, companies });
  }
  return out;
}

const ALL_DAYS = generateDailyData(90);

function aggregateWeekly(data) {
  const weeks = [];
  for (let i = 0; i < data.length; i += 7) {
    const chunk = data.slice(i, i + 7);
    weeks.push({
      date: chunk[0].date,
      tickers: Math.round(chunk.reduce((s, c) => s + c.tickers, 0) / chunk.length),
      companies: Math.round(chunk.reduce((s, c) => s + c.companies, 0) / chunk.length),
    });
  }
  return weeks;
}

function sumMentions(arr) {
  return arr.reduce((s, d) => s + d.tickers + d.companies, 0);
}

function pctChange(cur, prev) {
  if (prev === 0) return 0;
  return Math.round(((cur - prev) / prev) * 100);
}

const RANGE_OPTIONS = [
  { key: "week", label: "Last week" },
  { key: "month", label: "Last month" },
  { key: "all", label: "All time" },
];

function fmtDate(s) {
  const d = new Date(s + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const monthlyVolume = [
  { label: "MAR", tickers: 52, companies: 40 },
  { label: "APR", tickers: 65, companies: 48 },
  { label: "MAY", tickers: 48, companies: 42 },
  { label: "JUN", tickers: 72, companies: 60 },
  { label: "JUL", tickers: 20, companies: 15 }, 
];

const intradayWaves = [
  { hour: '8 AM', tickers: 10, companies: 8 },
  { hour: '10 AM', tickers: 45, companies: 30 }, 
  { hour: '12 PM', tickers: 20, companies: 15 },
  { hour: '2 PM', tickers: 25, companies: 20 },
  { hour: '4 PM', tickers: 55, companies: 40 }, 
  { hour: '6 PM', tickers: 15, companies: 10 },
];

const getDayDetails = (day) => {
  const rnd = seededRandom(day * 100);
  const emails = Math.floor(10 + rnd() * 25);
  const tickers = Math.floor(5 + rnd() * 20);
  const companies = Math.floor(3 + rnd() * 15);

  const subjects = [
    "Market update: New tickers extracted",
    "FWD: Daily analyst note",
    "Action required: Portfolio rebalancing",
    "Morning Briefing: Tech sector",
    "Internal: Mentions report",
    "BSE Alerts: Threshold breached",
    "NSE Daily summary",
    "Weekly Digest: Emerging Markets",
    "Automated Alert: Volume Spike"
  ];

  const mails = Array.from({ length: Math.floor(4 + rnd() * 8) }).map((_, i) => ({
    id: `${day}-${i}`,
    time: `${8 + Math.floor(rnd() * 8)}:${Math.floor(rnd() * 59).toString().padStart(2, '0')} AM`,
    subject: subjects[Math.floor(rnd() * subjects.length)],
    tCount: Math.floor(1 + rnd() * 5),
    cCount: Math.floor(1 + rnd() * 4)
  }));
  
  mails.sort((a, b) => b.time.localeCompare(a.time));
  return { emails, tickers, companies, mails };
};

/* ------------------------------------------------------------------ *
 * Animation & Utility Helpers
 * ------------------------------------------------------------------ */
function useSmoothNumber(target, duration = 600) {
  const [value, setValue] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    let start = null;
    let startVal = currentRef.current;
    let raf;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(startVal + (target - startVal) * eased);
      setValue(val);
      currentRef.current = val;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true);
        io.disconnect();
      }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown];
}

/* ------------------------------------------------------------------ *
 * Subcomponents
 * ------------------------------------------------------------------ */
function Card({ className = "", delay = 0, children }) {
  const [ref, shown] = useReveal();
  return (
    <div
      ref={ref}
      className={`bg-white rounded-2xl shadow-[0_10px_30px_-15px_rgba(76,70,150,0.25)] p-5 transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_20px_40px_-15px_rgba(76,70,150,0.35)] ${className}`}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "translateY(0)" : "translateY(18px)",
        transitionDelay: shown ? `${delay}ms` : "0ms",
      }}
    >
      {children}
    </div>
  );
}

function CardHeader({ icon, title, right }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <span className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: C.primaryLight, color: C.primary }}>
          {icon}
        </span>
        <span className="font-semibold text-sm" style={{ color: C.ink }}>
          {title}
        </span>
      </div>
      {right}
    </div>
  );
}

function Dot({ color }) {
  return <span className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5" style={{ background: color }} />;
}

function Select({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    function onClick(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);
  const selected = options.find((o) => o.key === value);
  return (
    <div ref={ref} className="relative z-20">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 text-xs font-medium rounded-full border px-3 py-1.5 transition-colors hover:bg-[#F6F5FF]" style={{ color: C.ink, borderColor: C.border }}>
        {selected.label}
        <ChevronDown size={13} style={{ color: C.muted, transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-36 bg-white rounded-xl border overflow-hidden shadow-[0_15px_35px_-10px_rgba(76,70,150,0.35)]" style={{ borderColor: C.border }}>
          {options.map((o) => (
            <button
              key={o.key}
              onClick={() => { onChange(o.key); setOpen(false); }}
              className="w-full text-left px-3.5 py-2.5 text-xs transition-colors hover:bg-[#F6F5FF]"
              style={{ color: o.key === value ? C.primary : C.ink, fontWeight: o.key === value ? 600 : 400 }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Calendar({ selectedDay, onSelectDay }) {
  const today = 3; 
  const days = [
    ["", "", "", 1, 2, 3, 4],
    [5, 6, 7, 8, 9, 10, 11],
    [12, 13, 14, 15, 16, 17, 18],
    [19, 20, 21, 22, 23, 24, 25],
    [26, 27, 28, 29, 30, 31, ""],
  ];

  return (
    <Card delay={80}>
      <div className="flex items-center justify-between mb-4">
        <ChevronLeft size={16} className="cursor-pointer transition-transform hover:-translate-x-0.5" style={{ color: C.muted }} />
        <span className="font-semibold text-sm" style={{ color: C.ink }}>July 2026</span>
        <ChevronRight size={16} className="cursor-pointer transition-transform hover:translate-x-0.5" style={{ color: C.muted }} />
      </div>
      <div className="grid grid-cols-7 text-[11px] mb-2" style={{ color: C.muted }}>
        {["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map((d) => (
          <div key={d} className="text-center">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-[13px]">
        {days.flat().map((day, i) => {
          const isSelected = day === selectedDay;
          const isToday = day === today;
          const isFuture = day !== "" && day > today;

          let btnStyle = {};
          let classes = "w-6 h-6 flex items-center justify-center rounded-full transition-all duration-300 relative ";

          if (day === "") {
          } else if (isFuture) {
             classes += "opacity-30 cursor-not-allowed";
             btnStyle = { color: C.muted };
          } else if (isSelected) {
             classes += "scale-110 shadow-md";
             btnStyle = { background: C.primary, color: "#fff", boxShadow: `0 0 0 4px ${C.primaryLight}` };
          } else {
             classes += "hover:bg-slate-100 hover:scale-110 cursor-pointer";
             btnStyle = { color: C.ink };
          }

          return (
            <div key={i} className="flex items-center justify-center h-6">
              {day !== "" && (
                <button disabled={isFuture} onClick={() => onSelectDay(day)} className={classes} style={btnStyle}>
                  {day}
                  {isToday && !isSelected && (
                    <span className="absolute -bottom-1 w-1 h-1 rounded-full bg-[#6C63FF]"></span>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function MonthSegment({ width, color, delay }) {
  const [w, setW] = useState("0%");
  useEffect(() => {
    const t = setTimeout(() => setW(width), delay);
    return () => clearTimeout(t);
  }, [width, delay]);
  return <div className="h-full rounded-full" style={{ width: w, background: color, transition: "width .8s cubic-bezier(.16,1,.3,1)" }} />;
}

/* ------------------------------------------------------------------ *
 * Upload Modal Component
 * ------------------------------------------------------------------ */
function UploadModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState("file");
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [textData, setTextData] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setFile(null);
        setTextData("");
        setIsExtracting(false);
        setActiveTab("file");
      }, 300);
    }
  }, [isOpen]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleExtract = () => {
    setIsExtracting(true);
    // Simulate API extraction delay
    setTimeout(() => {
      setIsExtracting(false);
      onClose();
    }, 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-in zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600"
        >
          <X size={20} />
        </button>

        <h2 className="text-lg font-bold text-slate-800 mb-4">Add Mail to Extract</h2>

        {/* Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl mb-5">
          <button 
            onClick={() => setActiveTab("file")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'file' ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <UploadCloud size={16} /> File Upload
          </button>
          <button 
            onClick={() => setActiveTab("text")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'text' ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <FileText size={16} /> Manual Entry
          </button>
        </div>

        {/* Content Area */}
        <div className="min-h-[160px] flex flex-col justify-center">
          {activeTab === "file" ? (
            <div 
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl transition-all duration-300 overflow-hidden ${
                dragActive ? 'border-[#6C63FF] bg-[#E4E1FC]' : file ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              {file ? (
                <div className="flex flex-col items-center animate-in zoom-in duration-300">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-3 shadow-inner">
                    <FileCheck size={24} />
                  </div>
                  <span className="text-sm font-medium text-emerald-800 text-center truncate max-w-full px-4">{file.name}</span>
                  <button onClick={() => setFile(null)} className="text-xs text-emerald-600 mt-2 hover:underline">Remove file</button>
                </div>
              ) : (
                <>
                  <UploadCloud size={32} className={`mb-3 transition-colors ${dragActive ? 'text-[#6C63FF]' : 'text-slate-400'}`} />
                  <p className="text-sm font-medium text-slate-600 text-center mb-1">
                    Drag & drop your mail file here
                  </p>
                  <p className="text-xs text-slate-400 text-center mb-4">
                    Supports .eml, .txt, .pdf
                  </p>
                  <label className="bg-white border border-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors shadow-sm">
                    Browse Files
                    <input type="file" className="hidden" onChange={handleFileSelect} />
                  </label>
                </>
              )}
            </div>
          ) : (
            <textarea 
              value={textData}
              onChange={(e) => setTextData(e.target.value)}
              placeholder="Paste raw email content here..."
              className="w-full h-40 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-[#6C63FF] focus:ring-2 focus:ring-[#E4E1FC] transition-all resize-none"
            />
          )}
        </div>

        {/* Action Button */}
        <button 
          onClick={handleExtract}
          disabled={(!file && !textData) || isExtracting}
          className={`w-full mt-5 py-3 rounded-xl flex items-center justify-center gap-2 font-semibold text-sm transition-all duration-300 ${
            (!file && !textData) ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-[#6C63FF] hover:bg-[#5B52E8] text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5'
          }`}
        >
          {isExtracting ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Extracting Data...
            </>
          ) : (
            "Extract Tickers & Companies"
          )}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Main Dashboard Layout
 * ------------------------------------------------------------------ */
export default function TickerExtractionDashboard() {
  const [query, setQuery] = useState("");
  const [range, setRange] = useState("all");
  const [selectedDay, setSelectedDay] = useState(3); 
  const [isModalOpen, setIsModalOpen] = useState(false);

  const upCount = useSmoothNumber(1974, 1000);
  const downCount = useSmoothNumber(287, 1000);

  const dayDetails = useMemo(() => getDayDetails(selectedDay), [selectedDay]);
  
  const filteredMails = useMemo(() => {
    if (!query) return dayDetails.mails;
    const lowerQ = query.toLowerCase();
    return dayDetails.mails.filter(mail => mail.subject.toLowerCase().includes(lowerQ));
  }, [query, dayDetails.mails]);

  const emailsToday = useSmoothNumber(dayDetails.emails);
  const tickersToday = useSmoothNumber(dayDetails.tickers);
  const companiesToday = useSmoothNumber(dayDetails.companies);

  const chartData = useMemo(() => {
    if (range === "week") return ALL_DAYS.slice(-7);
    if (range === "month") return ALL_DAYS.slice(-30);
    return aggregateWeekly(ALL_DAYS);
  }, [range]);

  const delta = useMemo(() => {
    if (range === "week") return pctChange(sumMentions(ALL_DAYS.slice(-7)), sumMentions(ALL_DAYS.slice(-14, -7)));
    if (range === "month") return pctChange(sumMentions(ALL_DAYS.slice(-30)), sumMentions(ALL_DAYS.slice(-60, -30)));
    return pctChange(sumMentions(ALL_DAYS.slice(-45)), sumMentions(ALL_DAYS.slice(0, 45)));
  }, [range]);

  const tickInterval = chartData.length > 20 ? Math.floor(chartData.length / 6) : 0;
  const monthlyMax = useMemo(() => Math.max(...monthlyVolume.map((m) => m.tickers + m.companies)), []);

  return (
    <div className="min-h-screen p-6 sm:p-10 relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${C.pageFrom}, ${C.pageTo})` }}>
      <style>{`
        @keyframes floatGlow { 0%, 100% { transform: translate(0,0); } 50% { transform: translate(-2%, 2%); } }
        .glow-a { animation: floatGlow 14s ease-in-out infinite; }
        .glow-b { animation: floatGlow 18s ease-in-out infinite reverse; }
        @keyframes livePulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .4; transform: scale(1.4); } }
        .live-dot { animation: livePulse 1.8s ease-in-out infinite; }
        @keyframes slideInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-up { animation: slideInUp 0.4s cubic-bezier(.16,1,.3,1) forwards; }
        .custom-scroll::-webkit-scrollbar { width: 4px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 10px; }
      `}</style>

      {/* Upload Modal */}
      <UploadModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />

      {/* Ambient backgrounds */}
      <div className="glow-a pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full opacity-40 blur-3xl" style={{ background: C.primary }} />
      <div className="glow-b pointer-events-none absolute bottom-0 right-0 w-96 h-96 rounded-full opacity-30 blur-3xl" style={{ background: C.secondary }} />

      <div className="max-w-[1320px] mx-auto rounded-[28px] p-5 sm:p-7 relative" style={{ background: `${C.panel}CC`, backdropFilter: "blur(6px)" }}>
        
        {/* Header & Search / Add New Mail */}
        <div className="flex items-center justify-between flex-wrap gap-4 mb-6 px-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full live-dot" style={{ background: C.primary }} />
            <span className="text-xs font-medium tracking-wide" style={{ color: C.muted }}>
              Live · scanning inbox for tickers &amp; companies
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-[0_5px_15px_-5px_rgba(76,70,150,0.15)] transition-all duration-300 focus-within:shadow-[0_0_0_3px_#E4E1FC]">
              <Search size={14} style={{ color: C.muted }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search extracted emails..."
                className="outline-none text-sm bg-transparent w-40 sm:w-52"
                style={{ color: C.ink }}
              />
              {/* Conditional Cross Icon */}
              {query && (
                <button onClick={() => setQuery("")} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Add Mail Button */}
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 bg-[#6C63FF] hover:bg-[#5B52E8] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-[0_5px_15px_-5px_rgba(108,99,255,0.4)] hover:shadow-[0_8px_20px_-5px_rgba(108,99,255,0.6)] hover:-translate-y-0.5 transition-all duration-300"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Add Mail</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          <Card delay={0}>
            <div className="flex items-center justify-between mb-5">
              <span className="font-semibold text-sm" style={{ color: C.ink }}>Ticker mentions</span>
              <span className="text-xs font-medium rounded-full border px-3 py-1.5" style={{ color: C.ink, borderColor: C.border }}>Week</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ArrowUp size={18} style={{ color: C.primary }} />
              <span className="text-3xl font-bold tabular-nums" style={{ color: C.ink }}>{upCount.toLocaleString()}</span>
            </div>
            <p className="text-xs mt-1 mb-5" style={{ color: C.muted }}>New ticker mentions extracted from inbound mail this week</p>
            <div className="h-px mb-5" style={{ background: C.border }} />
            <div className="flex items-center gap-1.5">
              <ArrowDown size={18} style={{ color: C.secondary }} />
              <span className="text-3xl font-bold tabular-nums" style={{ color: C.ink }}>{downCount.toLocaleString()}</span>
            </div>
            <p className="text-xs mt-1" style={{ color: C.muted }}>Duplicate mentions filtered out before logging</p>
          </Card>

          <Calendar selectedDay={selectedDay} onSelectDay={setSelectedDay} />

          <Card delay={160}>
            <div className="flex items-center justify-between mb-5">
              <span className="font-semibold text-sm" style={{ color: C.ink }}>
                Snapshot: {selectedDay === 3 ? "Today" : `Jul ${selectedDay}`}
              </span>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: C.primaryLight, color: C.primary }}><Mail size={16} /></span>
                <div>
                  <div className="text-lg font-bold tabular-nums" style={{ color: C.ink }}>{emailsToday}</div>
                  <div className="text-xs" style={{ color: C.muted }}>Emails scanned</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: C.primaryLight, color: C.primary }}><Hash size={16} /></span>
                <div>
                  <div className="text-lg font-bold tabular-nums" style={{ color: C.ink }}>{tickersToday}</div>
                  <div className="text-xs" style={{ color: C.muted }}>Unique tickers</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: C.secondaryLight, color: C.secondaryDark }}><Building2 size={16} /></span>
                <div>
                  <div className="text-lg font-bold tabular-nums" style={{ color: C.ink }}>{companiesToday}</div>
                  <div className="text-xs" style={{ color: C.muted }}>Unique companies</div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="md:col-start-1 md:col-span-2 md:row-start-2" delay={100}>
            <div className="flex items-center justify-between mb-1">
              <CardHeader icon={<TrendingUp size={15} />} title="Extraction trend" right={null} />
              <Select value={range} options={RANGE_OPTIONS} onChange={setRange} />
            </div>
            <div className="flex items-center gap-2 mb-2">
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full" style={{ color: delta >= 0 ? C.primary : C.secondary, background: delta >= 0 ? C.primaryLight : C.secondaryLight }}>
                {delta >= 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />} {Math.abs(delta)}%
              </span>
              <span className="text-xs" style={{ color: C.muted }}>vs previous period</span>
            </div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={fmtDate} interval={tickInterval} />
                  <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 12 }} labelFormatter={fmtDate} />
                  <Line type="monotone" dataKey="tickers" stroke={C.primary} strokeWidth={2.5} dot={{ r: 2.5, fill: C.primary, strokeWidth: 0 }} activeDot={{ r: 5 }} isAnimationActive animationDuration={700} />
                  <Line type="monotone" dataKey="companies" stroke={C.secondary} strokeWidth={2.5} dot={{ r: 2.5, fill: C.secondary, strokeWidth: 0 }} activeDot={{ r: 5 }} isAnimationActive animationDuration={700} animationBegin={120} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-5 justify-center mt-1">
              <span className="flex items-center text-xs" style={{ color: C.muted }}><Dot color={C.primary} /> Tickers</span>
              <span className="flex items-center text-xs" style={{ color: C.muted }}><Dot color={C.secondary} /> Companies</span>
            </div>
          </Card>

          <Card className="md:col-start-3 md:row-start-2" delay={260}>
            <CardHeader icon={<Waves size={15} />} title="Intraday Velocity" />
            <p className="text-xs -mt-2 mb-2" style={{ color: C.muted }}>Hourly extraction volume spikes</p>
            
            <div className="h-[88px] mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={intradayWaves} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tickFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.primary} stopOpacity={0.5} />
                      <stop offset="100%" stopColor={C.primary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="tickers" stroke={C.primary} strokeWidth={2} fill="url(#tickFill)" animationDuration={1300} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            <div className="h-[88px] mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={intradayWaves} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="compFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.secondary} stopOpacity={0.55} />
                      <stop offset="100%" stopColor={C.secondary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="companies" stroke={C.secondary} strokeWidth={2} fill="url(#compFill)" animationDuration={1300} animationBegin={200} />
                  <XAxis dataKey="hour" tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card delay={140}>
            <CardHeader icon={<Layers size={15} />} title="Historical monthly" />
            <div className="space-y-5 mt-6">
              {monthlyVolume.map((m, mi) => {
                const w = (v) => `${(v / monthlyMax) * 100}%`;
                return (
                  <div key={m.label} className="flex items-center gap-3">
                    <span className="text-xs font-semibold w-8" style={{ color: C.muted }}>{m.label}</span>
                    <div className="flex-1 flex gap-1 h-3 items-center">
                      <MonthSegment width={w(m.tickers)} color={C.primary} delay={200 + mi * 90} />
                      <MonthSegment width={w(m.companies)} color={C.secondary} delay={260 + mi * 90} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-7 text-[11px]" style={{ color: C.muted }}>
              <span className="flex items-center"><Dot color={C.primary} /> Tickers</span>
              <span className="flex items-center"><Dot color={C.secondary} /> Companies</span>
            </div>
          </Card>

          <Card className="md:col-start-2 md:col-span-2" delay={200}>
            <div className="flex items-center justify-between mb-4 border-b pb-3" style={{ borderColor: C.border }}>
              <CardHeader icon={<Inbox size={15} />} title={`Parsed Email Feed — Jul ${selectedDay}`} right={null} />
              <span className="text-xs font-medium bg-slate-50 px-2 py-1 rounded text-slate-500">
                {filteredMails.length} emails matched
              </span>
            </div>
            
            <div key={`mail-list-${selectedDay}-${query}`} className="animate-slide-up h-56 overflow-y-auto custom-scroll pr-2">
              <div className="space-y-2">
                {filteredMails.length > 0 ? (
                  filteredMails.map((mail) => (
                    <div key={mail.id} className="flex items-center justify-between p-3 rounded-xl transition-colors hover:bg-[#F9FAFB] border border-transparent hover:border-[#EEF0F8]">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="bg-[#F2F4FC] p-2 rounded-lg text-[#6C63FF]">
                           <Mail size={14} />
                        </div>
                        <div className="flex flex-col overflow-hidden">
                          <span className="text-sm font-semibold truncate" style={{ color: C.ink }}>
                            {mail.subject}
                          </span>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px]" style={{ color: C.muted }}>
                            <span className="flex items-center gap-1"><Clock size={10} /> {mail.time}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <span className="flex items-center gap-1 text-[11px] font-medium bg-[#E4E1FC] px-2 py-1 rounded" style={{ color: C.primaryDark }}>
                          <Hash size={10}/> {mail.tCount}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] font-medium bg-[#FEE2E2] px-2 py-1 rounded" style={{ color: C.secondaryDark }}>
                          <Building2 size={10}/> {mail.cCount}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    No emails found matching "{query}"
                  </div>
                )}
              </div>
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
}