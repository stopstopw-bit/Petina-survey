import { useState, useEffect, useMemo } from "react";

// ─── Storage helpers ───────────────────────────────────────────────────────────
const STORAGE_KEY = "cat_survey_responses";
function loadResponses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
function saveResponse(r) {
  try {
    const all = loadResponses();
    all.push({ ...r, id: Date.now(), submittedAt: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    return all;
  } catch { return []; }
}

// ─── Data ──────────────────────────────────────────────────────────────────────
const REGIONS = {
  "กรุงเทพมหานคร": "กลาง", "นนทบุรี": "กลาง", "ปทุมธานี": "กลาง", "สมุทรปราการ": "กลาง",
  "เชียงใหม่": "เหนือ", "เชียงราย": "เหนือ", "ลำปาง": "เหนือ", "พิษณุโลก": "เหนือ",
  "ขอนแก่น": "อีสาน", "อุดรธานี": "อีสาน", "นครราชสีมา": "อีสาน", "อุบลราชธานี": "อีสาน",
  "ชลบุรี": "ตะวันออก", "ระยอง": "ตะวันออก", "จันทบุรี": "ตะวันออก",
  "ภูเก็ต": "ใต้", "สุราษฎร์ธานี": "ใต้", "นครศรีธรรมราช": "ใต้", "สงขลา": "ใต้",
  "อื่นๆ": "อื่นๆ",
};

const QUESTIONS = [
  // ── ข้อมูลส่วนตัว ──
  {
    id: "province", section: "profile", type: "grid",
    scene: "📍", situation: "คุณอยู่จังหวัดไหน?",
    hint: "เลือกจังหวัดที่อยู่ปัจจุบัน",
    options: Object.keys(REGIONS).map(p => ({ emoji: "📌", label: p, value: p })),
  },
  {
    id: "owner_age", section: "profile", type: "card",
    scene: "🎂", situation: "คุณอายุเท่าไหร่?",
    hint: "ไม่บอกก็ได้นะ... แต่ช่วยได้มาก 😅",
    options: [
      { emoji: "🧑", label: "น้อยกว่า 25 ปี", value: "under25" },
      { emoji: "👩", label: "25–34 ปี", value: "25-34" },
      { emoji: "🧑‍💼", label: "35–44 ปี", value: "35-44" },
      { emoji: "👨‍🦳", label: "45 ปีขึ้นไป", value: "45plus" },
    ],
  },
  {
    id: "num_cats", section: "profile", type: "card",
    scene: "🐱", situation: "มีแมวกี่ตัวที่บ้าน?",
    hint: "นับรวมทุกตัวเลย!",
    options: [
      { emoji: "1️⃣", label: "1 ตัว", value: "1" },
      { emoji: "2️⃣", label: "2 ตัว", value: "2" },
      { emoji: "🔢", label: "3–5 ตัว", value: "3-5" },
      { emoji: "🏠", label: "6 ตัวขึ้นไป (ฟาร์มแมว!)", value: "6plus" },
    ],
  },
  {
    id: "monthly_spend", section: "economy", type: "card",
    scene: "💸", situation: "แต่ละเดือนจ่ายเงินให้แมวไปเท่าไหร่?",
    hint: "รวมอาหาร ของเล่น หมอ ทุกอย่างเลย",
    options: [
      { emoji: "🪙", label: "น้อยกว่า 500 บาท", value: "under500" },
      { emoji: "💵", label: "500–1,500 บาท", value: "500-1500" },
      { emoji: "💴", label: "1,500–3,000 บาท", value: "1500-3000" },
      { emoji: "💎", label: "มากกว่า 3,000 บาท", value: "over3000" },
    ],
  },
  {
    id: "supplement_spend", section: "economy", type: "card",
    scene: "💊", situation: "จ่ายค่าอาหารเสริมแมวเดือนละเท่าไหร่?",
    hint: "ถ้าไม่ได้ซื้อเลยก็เลือกได้นะ",
    options: [
      { emoji: "🙅", label: "ไม่ได้ซื้อเลย", value: "zero" },
      { emoji: "🪙", label: "ต่ำกว่า 300 บาท", value: "under300" },
      { emoji: "💵", label: "300–800 บาท", value: "300-800" },
      { emoji: "💴", label: "มากกว่า 800 บาท", value: "over800" },
    ],
  },
  {
    id: "buy_channel", section: "economy", type: "card",
    scene: "🛒", situation: "ซื้ออาหารเสริมแมวจากไหนบ่อยที่สุด?",
    hint: "เลือกช่องทางหลักที่ใช้",
    options: [
      { emoji: "📱", label: "Shopee / Lazada", value: "online_market" },
      { emoji: "🏥", label: "คลินิก / โรงพยาบาลสัตว์", value: "vet" },
      { emoji: "🏪", label: "ร้านค้าออนไลน์ IG/FB", value: "social" },
      { emoji: "🏬", label: "ร้านสัตว์เลี้ยง / ซูเปอร์มาร์เก็ต", value: "offline" },
    ],
  },
  {
    id: "trust_factor", section: "economy", type: "card",
    scene: "🤝", situation: "อะไรทำให้คุณตัดสินใจซื้ออาหารเสริมได้มากที่สุด?",
    hint: "ปัจจัยที่สำคัญที่สุดสำหรับคุณ",
    options: [
      { emoji: "👨‍⚕️", label: "สัตวแพทย์แนะนำ", value: "vet_rec" },
      { emoji: "⭐", label: "รีวิวจากคนอื่น", value: "review" },
      { emoji: "🔬", label: "มีงานวิจัยรับรอง", value: "research" },
      { emoji: "💰", label: "ราคาคุ้มค่า", value: "price" },
    ],
  },
  // ── ปัญหาสุขภาพ ──
  {
    id: "top_concern", section: "health", type: "card",
    scene: "😟", situation: "ปัญหาใหญ่ที่สุดของน้องแมวตอนนี้คืออะไร?",
    hint: "เลือกที่กังวลที่สุดก่อนเลย",
    options: [
      { emoji: "✨", label: "ขนร่วง / ขนหยาบ / ผิวแห้ง", value: "coat", concern: "coat" },
      { emoji: "🦠", label: "ท้องเสีย / อาเจียน / ย่อยไม่ดี", value: "digestion", concern: "digestion" },
      { emoji: "🦴", label: "ข้อแข็ง / เดินช้า / ขึ้นลงลำบาก", value: "joint", concern: "joint" },
      { emoji: "⚖️", label: "น้ำหนักเกิน / กินมาก / กินน้อย", value: "weight", concern: "weight" },
    ],
  },
  {
    id: "secondary_concern", section: "health", type: "card",
    scene: "🤔", situation: "มีปัญหาอื่นอีกไหม?",
    hint: "เลือกอันที่กังวลรองลงมา",
    options: [
      { emoji: "💧", label: "ฉี่บ่อย / ฉี่น้อย / ทางเดินปัสสาวะ", value: "urinary", concern: "urinary" },
      { emoji: "🧠", label: "เครียด / ซ่อนตัว / ขู่คนอื่น", value: "stress", concern: "stress" },
      { emoji: "🛡️", label: "ภูมิคุ้มกันอ่อน / ป่วยบ่อย", value: "immune", concern: "immune" },
      { emoji: "😸", label: "ตอนนี้ไม่มีปัญหาอะไร", value: "none", concern: "none" },
    ],
  },
  {
    id: "vet_freq", section: "health", type: "card",
    scene: "🏥", situation: "ไปหาหมอสัตว์บ่อยแค่ไหน?",
    hint: "เฉลี่ยต่อปีนะ",
    options: [
      { emoji: "🚨", label: "มากกว่า 5 ครั้ง/ปี (ป่วยบ่อย)", value: "frequent" },
      { emoji: "📅", label: "2–4 ครั้ง/ปี", value: "regular" },
      { emoji: "🎯", label: "1 ครั้ง/ปี (ฉีดวัคซีนอย่างเดียว)", value: "yearly" },
      { emoji: "😬", label: "ไม่ค่อยไปเลย", value: "rarely" },
    ],
  },
  {
    id: "cat_age", section: "profile", type: "card",
    scene: "🐣", situation: "น้องแมวอายุเท่าไหร่?",
    hint: "ถ้ามีหลายตัว เอาตัวที่คุณกังวลที่สุด",
    options: [
      { emoji: "🐱", label: "น้อยกว่า 1 ปี (ลูกแมว)", value: "kitten" },
      { emoji: "😸", label: "1–5 ปี (วัยหนุ่มสาว)", value: "young" },
      { emoji: "🐈", label: "6–10 ปี (วัยกลางคน)", value: "adult" },
      { emoji: "👴", label: "มากกว่า 10 ปี (ผู้อาวุโส)", value: "senior" },
    ],
  },
];

// ─── Dummy seed data for dashboard demo ────────────────────────────────────────
function seedDemoData() {
  if (loadResponses().length > 0) return;
  const demos = [
    { province:"กรุงเทพมหานคร", owner_age:"25-34", num_cats:"1", monthly_spend:"500-1500", supplement_spend:"300-800", buy_channel:"online_market", trust_factor:"review", top_concern:{value:"coat",concern:"coat"}, secondary_concern:{value:"digestion",concern:"digestion"}, vet_freq:"regular", cat_age:"young" },
    { province:"เชียงใหม่", owner_age:"25-34", num_cats:"2", monthly_spend:"1500-3000", supplement_spend:"300-800", buy_channel:"vet", trust_factor:"vet_rec", top_concern:{value:"joint",concern:"joint"}, secondary_concern:{value:"none",concern:"none"}, vet_freq:"regular", cat_age:"adult" },
    { province:"กรุงเทพมหานคร", owner_age:"35-44", num_cats:"1", monthly_spend:"1500-3000", supplement_spend:"over800", buy_channel:"social", trust_factor:"research", top_concern:{value:"digestion",concern:"digestion"}, secondary_concern:{value:"stress",concern:"stress"}, vet_freq:"frequent", cat_age:"young" },
    { province:"ขอนแก่น", owner_age:"under25", num_cats:"1", monthly_spend:"under500", supplement_spend:"zero", buy_channel:"offline", trust_factor:"price", top_concern:{value:"coat",concern:"coat"}, secondary_concern:{value:"weight",concern:"weight"}, vet_freq:"yearly", cat_age:"kitten" },
    { province:"ชลบุรี", owner_age:"25-34", num_cats:"3-5", monthly_spend:"over3000", supplement_spend:"over800", buy_channel:"vet", trust_factor:"vet_rec", top_concern:{value:"weight",concern:"weight"}, secondary_concern:{value:"urinary",concern:"urinary"}, vet_freq:"frequent", cat_age:"adult" },
    { province:"ภูเก็ต", owner_age:"35-44", num_cats:"2", monthly_spend:"1500-3000", supplement_spend:"300-800", buy_channel:"online_market", trust_factor:"review", top_concern:{value:"coat",concern:"coat"}, secondary_concern:{value:"immune",concern:"immune"}, vet_freq:"regular", cat_age:"senior" },
    { province:"กรุงเทพมหานคร", owner_age:"25-34", num_cats:"1", monthly_spend:"500-1500", supplement_spend:"under300", buy_channel:"social", trust_factor:"review", top_concern:{value:"digestion",concern:"digestion"}, secondary_concern:{value:"stress",concern:"stress"}, vet_freq:"yearly", cat_age:"young" },
    { province:"นนทบุรี", owner_age:"45plus", num_cats:"2", monthly_spend:"1500-3000", supplement_spend:"300-800", buy_channel:"offline", trust_factor:"vet_rec", top_concern:{value:"joint",concern:"joint"}, secondary_concern:{value:"none",concern:"none"}, vet_freq:"regular", cat_age:"senior" },
    { province:"เชียงใหม่", owner_age:"25-34", num_cats:"1", monthly_spend:"500-1500", supplement_spend:"zero", buy_channel:"online_market", trust_factor:"price", top_concern:{value:"coat",concern:"coat"}, secondary_concern:{value:"digestion",concern:"digestion"}, vet_freq:"yearly", cat_age:"young" },
    { province:"กรุงเทพมหานคร", owner_age:"35-44", num_cats:"3-5", monthly_spend:"over3000", supplement_spend:"over800", buy_channel:"vet", trust_factor:"research", top_concern:{value:"weight",concern:"weight"}, secondary_concern:{value:"urinary",concern:"urinary"}, vet_freq:"frequent", cat_age:"adult" },
  ];
  const all = demos.map((d,i) => ({...d, id: i+1, catName:`แมวตัวอย่าง${i+1}`, submittedAt: new Date(Date.now()-i*86400000).toISOString()}));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

// ─── Helper ────────────────────────────────────────────────────────────────────
function count(arr, key, val) { return arr.filter(r => {
  const v = r[key]; return typeof v === "object" ? v?.value === val : v === val;
}).length; }
function pct(n, total) { return total ? Math.round((n/total)*100) : 0; }
function topN(arr, key, n=5) {
  const map = {};
  arr.forEach(r => { const v = typeof r[key]==="object"?r[key]?.value:r[key]; if(v&&v!=="none") map[v]=(map[v]||0)+1; });
  return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,n);
}

const CONCERN_INFO = {
  coat:      { label:"ขนและผิวหนัง",     emoji:"✨", color:"#ec4899" },
  digestion: { label:"ระบบย่อยอาหาร",    emoji:"🦠", color:"#f59e0b" },
  joint:     { label:"ข้อกระดูก",         emoji:"🦴", color:"#8b5cf6" },
  weight:    { label:"น้ำหนัก",           emoji:"⚖️", color:"#10b981" },
  urinary:   { label:"ทางเดินปัสสาวะ",   emoji:"💧", color:"#06b6d4" },
  stress:    { label:"ความเครียด",        emoji:"🧠", color:"#3b82f6" },
  immune:    { label:"ภูมิคุ้มกัน",       emoji:"🛡️", color:"#ef4444" },
};
const SPEND_LABELS = { zero:"ไม่ซื้อ", under300:"<300฿", "300-800":"300–800฿", over800:">800฿" };
const CHANNEL_LABELS = { online_market:"Shopee/Lazada", vet:"คลินิกสัตว์", social:"IG/FB", offline:"ร้านค้า" };
const TRUST_LABELS = { vet_rec:"สัตวแพทย์แนะนำ", review:"รีวิว", research:"งานวิจัย", price:"ราคา" };
const AGE_LABELS = { under25:"<25 ปี", "25-34":"25–34", "35-44":"35–44", "45plus":"45+" };
const CAT_AGE_LABELS = { kitten:"ลูกแมว", young:"1–5 ปี", adult:"6–10 ปี", senior:">10 ปี" };

// ─── Mini chart components ─────────────────────────────────────────────────────
function HBar({ label, value, max, color, emoji }) {
  const w = max ? Math.round((value/max)*100) : 0;
  return (
    <div style={{marginBottom:10}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
        <span style={{fontSize:13,color:"#e2e8f0"}}>{emoji} {label}</span>
        <span style={{fontSize:13,fontWeight:700,color}}>{value} <span style={{color:"#64748b",fontWeight:400,fontSize:11}}>คน</span></span>
      </div>
      <div style={{background:"#1e293b",borderRadius:50,height:10,overflow:"hidden"}}>
        <div style={{width:`${w}%`,height:"100%",background:color,borderRadius:50,transition:"width 1s ease"}}/>
      </div>
    </div>
  );
}
function DonutSlice({ data, total }) {
  let offset = 0;
  const r = 60, cx = 70, cy = 70, circumference = 2*Math.PI*r;
  return (
    <svg width={140} height={140}>
      {data.map((d,i) => {
        const pctVal = total ? d.value/total : 0;
        const dash = pctVal * circumference;
        const gap = circumference - dash;
        const rot = offset * 360;
        offset += pctVal;
        return <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={d.color} strokeWidth={22}
          strokeDasharray={`${dash} ${gap}`} strokeDashoffset={circumference/4}
          transform={`rotate(${rot} ${cx} ${cy})`} style={{transition:"stroke-dasharray 1s ease"}}/>;
      })}
      <circle cx={cx} cy={cy} r={49} fill="#0f172a"/>
      <text x={cx} y={cy-6} textAnchor="middle" fill="#f1f5f9" fontSize={20} fontWeight={700}>{total}</text>
      <text x={cx} y={cy+12} textAnchor="middle" fill="#64748b" fontSize={10}>ตอบแล้ว</text>
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [page, setPage] = useState("survey"); // survey | dashboard
  const [responses, setResponses] = useState([]);

  useEffect(() => { seedDemoData(); setResponses(loadResponses()); }, []);

  return (
    <div style={{minHeight:"100vh",background:page==="survey"?"linear-gradient(135deg,#fdf2f8,#fce7f3,#ede9fe)":"#0f172a",fontFamily:"'Mitr',sans-serif",transition:"background 0.5s"}}>
      <link href="https://fonts.googleapis.com/css2?family=Mitr:wght@300;400;500;600&family=Lilita+One&display=swap" rel="stylesheet"/>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#334155;border-radius:2px}
        @keyframes bounceIn{0%{transform:scale(0.6);opacity:0}70%{transform:scale(1.05)}100%{transform:scale(1);opacity:1}}
        @keyframes slideUp{from{transform:translateY(24px);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
        .opt{background:white;border:2.5px solid #f9a8d4;border-radius:18px;padding:14px 18px;cursor:pointer;display:flex;align-items:center;gap:12px;transition:all 0.18s;box-shadow:0 2px 10px #f9a8d422;width:100%;text-align:left;font-family:'Mitr',sans-serif}
        .opt:hover{border-color:#ec4899;transform:translateY(-2px) scale(1.02);box-shadow:0 8px 22px #ec489933}
        .opt.sel{border-color:#ec4899;background:linear-gradient(135deg,#fdf2f8,#fce7f3);box-shadow:0 6px 20px #ec489944}
        .grid-opt{background:white;border:2px solid #f9a8d4;border-radius:12px;padding:10px 8px;cursor:pointer;transition:all 0.15s;font-family:'Mitr',sans-serif;font-size:12px;color:#831843;text-align:center}
        .grid-opt:hover{border-color:#ec4899;background:#fdf2f8;transform:scale(1.04)}
        .grid-opt.sel{border-color:#ec4899;background:linear-gradient(135deg,#fdf2f8,#fce7f3);font-weight:600}
        .tab{background:none;border:none;padding:10px 20px;cursor:pointer;font-family:'Mitr',sans-serif;font-size:14px;color:#94a3b8;border-bottom:2px solid transparent;transition:all 0.2s}
        .tab.active{color:#ec4899;border-bottom-color:#ec4899}
        .kpi{background:#1e293b;border-radius:16px;padding:20px;border:1px solid #334155}
        .card-d{background:#1e293b;border-radius:20px;padding:22px;border:1px solid #334155}
        .pill{display:inline-block;padding:4px 12px;border-radius:50px;font-size:11px;font-weight:600}
      `}</style>

      {/* Top nav */}
      <div style={{background:page==="survey"?"rgba(255,255,255,0.7)":"#0f172a",backdropFilter:"blur(12px)",borderBottom:`1px solid ${page==="survey"?"#f9a8d4":"#1e293b"}`,padding:"0 20px",position:"sticky",top:0,zIndex:50}}>
        <div style={{maxWidth:900,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"14px 0"}}>
            <span style={{fontSize:24,animation:"wiggle 2s ease-in-out infinite",display:"inline-block"}}>🐾</span>
            <span style={{fontFamily:"'Lilita One',cursive",fontSize:16,color:page==="survey"?"#831843":"#f1f5f9",letterSpacing:1}}>CAT INSIGHT</span>
          </div>
          <div style={{display:"flex"}}>
            <button className={`tab${page==="survey"?" active":""}`} onClick={()=>setPage("survey")}>📝 แบบสอบถาม</button>
            <button className={`tab${page==="dashboard"?" active":""}`} onClick={()=>setPage("dashboard")}>📊 Dashboard</button>
          </div>
        </div>
      </div>

      {page==="survey"
        ? <SurveyPage responses={responses} setResponses={setResponses} setPage={setPage}/>
        : <DashboardPage responses={responses}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  SURVEY
// ═══════════════════════════════════════════════════════════════════════════════
function SurveyPage({ responses, setResponses, setPage }) {
  const [phase, setPhase] = useState("intro");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [selected, setSelected] = useState(null);
  const [animating, setAnimating] = useState(false);
  const [catName, setCatName] = useState("");
  const [shake, setShake] = useState(false);

  const q = QUESTIONS[current];

  const handleSelect = (opt) => {
    if (animating) return;
    setSelected(opt.value);
    setTimeout(() => {
      const newAnswers = { ...answers, [q.id]: opt };
      setAnswers(newAnswers);
      setAnimating(true);
      setTimeout(() => {
        if (current < QUESTIONS.length - 1) {
          setCurrent(c => c+1); setSelected(null); setAnimating(false);
        } else {
          const all = saveResponse({ catName, ...Object.fromEntries(Object.entries(newAnswers)) });
          setResponses(all);
          setPhase("done");
        }
      }, 350);
    }, 450);
  };

  if (phase === "intro") return (
    <div style={{maxWidth:480,margin:"0 auto",padding:"40px 16px",animation:"bounceIn 0.5s ease"}}>
      <div style={{textAlign:"center",marginBottom:28}}>
        <div style={{fontSize:80,display:"inline-block",animation:"wiggle 2.5s ease-in-out infinite",filter:"drop-shadow(0 6px 18px #ec489944)"}}>🐱</div>
        <h1 style={{fontFamily:"'Lilita One',cursive",fontSize:30,color:"#831843",marginTop:12,lineHeight:1.2}}>แมวของคุณต้องการอะไร?</h1>
        <p style={{color:"#9d4e7a",fontSize:14,marginTop:10,lineHeight:1.8}}>ตอบ 12 ข้อ ใช้เวลาแค่ 3 นาที<br/>ช่วยให้เราพัฒนาผลิตภัณฑ์ที่ตรงใจคุณมากขึ้น 💕</p>
        <div style={{display:"flex",gap:8,justifyContent:"center",marginTop:14,flexWrap:"wrap"}}>
          {["🔒 ไม่เก็บข้อมูลส่วนตัว","⚡ 3 นาทีเท่านั้น","🎁 ฟรี 100%"].map(t=>(
            <span key={t} style={{background:"#fce7f3",color:"#be185d",padding:"5px 12px",borderRadius:50,fontSize:11,fontWeight:500}}>{t}</span>
          ))}
        </div>
      </div>
      <div style={{background:"white",borderRadius:24,padding:24,boxShadow:"0 8px 32px #f9a8d433",marginBottom:20}}>
        <p style={{color:"#9d4e7a",fontSize:14,textAlign:"center",marginBottom:12}}>ชื่อน้องแมวของคุณคือ?</p>
        <div style={{animation:shake?"shake 0.4s ease":"none"}}>
          <input style={{border:"2.5px solid #f9a8d4",borderRadius:14,padding:"12px 18px",fontFamily:"'Mitr',sans-serif",fontSize:16,color:"#831843",background:"white",outline:"none",width:"100%",textAlign:"center",transition:"border 0.2s"}}
            placeholder="เช่น มูมู่, พีช, โดนัท..."
            value={catName} onChange={e=>setCatName(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&(catName.trim()?setPhase("quiz"):(setShake(true),setTimeout(()=>setShake(false),500)))}
            onFocus={e=>e.target.style.borderColor="#ec4899"} onBlur={e=>e.target.style.borderColor="#f9a8d4"}/>
        </div>
      </div>
      <div style={{textAlign:"center"}}>
        <button style={{background:"linear-gradient(135deg,#ec4899,#a855f7)",border:"none",borderRadius:50,padding:"15px 40px",color:"white",fontFamily:"'Lilita One',cursive",fontSize:18,cursor:"pointer",boxShadow:"0 6px 20px #ec489955",letterSpacing:1,transition:"all 0.2s"}}
          onClick={()=>{if(!catName.trim()){setShake(true);setTimeout(()=>setShake(false),500);return;}setPhase("quiz");}}>
          เริ่มเลย! 🚀
        </button>
      </div>
    </div>
  );

  if (phase === "done") return (
    <div style={{maxWidth:480,margin:"0 auto",padding:"40px 16px",textAlign:"center",animation:"bounceIn 0.5s ease"}}>
      <div style={{fontSize:80,marginBottom:16}}>🎉</div>
      <h2 style={{fontFamily:"'Lilita One',cursive",fontSize:28,color:"#831843",marginBottom:8}}>ขอบคุณมากเลย!</h2>
      <p style={{color:"#9d4e7a",fontSize:15,lineHeight:1.8,marginBottom:28}}>
        ข้อมูลของคุณจะช่วยให้เราพัฒนา<br/>ผลิตภัณฑ์ที่ดีที่สุดสำหรับน้อง <strong style={{color:"#831843"}}>{catName}</strong> 🐾
      </p>
      <div style={{background:"white",borderRadius:24,padding:20,boxShadow:"0 8px 32px #f9a8d433",marginBottom:20}}>
        <p style={{color:"#be185d",fontSize:13,marginBottom:12}}>ผลรวมจากทุกคนที่ตอบ ({responses.length} คน)</p>
        {(() => {
          const allConcerns = responses.flatMap(r => [r.top_concern?.concern, r.secondary_concern?.concern].filter(c=>c&&c!=="none"));
          const map = {}; allConcerns.forEach(c=>{map[c]=(map[c]||0)+1;});
          return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([c,n])=>{
            const info = CONCERN_INFO[c]; if(!info) return null;
            return <div key={c} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid #fce7f3"}}>
              <span style={{fontSize:14,color:"#831843"}}>{info.emoji} {info.label}</span>
              <span style={{fontWeight:700,color:info.color,fontSize:14}}>{n} คน</span>
            </div>;
          });
        })()}
      </div>
      <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}>
        <button style={{background:"linear-gradient(135deg,#ec4899,#a855f7)",border:"none",borderRadius:50,padding:"13px 28px",color:"white",fontFamily:"'Mitr',sans-serif",fontSize:14,fontWeight:600,cursor:"pointer",boxShadow:"0 4px 16px #ec489944"}} onClick={()=>setPage("dashboard")}>
          📊 ดู Dashboard
        </button>
        <button style={{background:"#fce7f3",border:"2px solid #f9a8d4",borderRadius:50,padding:"13px 28px",color:"#831843",fontFamily:"'Mitr',sans-serif",fontSize:14,fontWeight:600,cursor:"pointer"}}
          onClick={()=>{setPhase("intro");setCurrent(0);setAnswers({});setSelected(null);setCatName("");}}>
          🔄 ทำใหม่
        </button>
      </div>
    </div>
  );

  // QUIZ
  const progress = ((current)/QUESTIONS.length)*100;
  return (
    <div style={{maxWidth:480,margin:"0 auto",padding:"24px 16px",animation:animating?"fadeIn 0.3s ease reverse":"slideUp 0.35s ease"}}>
      {/* Progress */}
      <div style={{marginBottom:18}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
          <span style={{fontSize:12,color:"#be185d",fontWeight:500}}>ข้อ {current+1} / {QUESTIONS.length}</span>
          <span style={{fontSize:11,color:"#c084fc"}}>{q.section==="profile"?"👤 ข้อมูลส่วนตัว":q.section==="economy"?"💰 ค่าใช้จ่าย":"🐱 สุขภาพแมว"}</span>
        </div>
        <div style={{background:"#fce7f3",borderRadius:50,height:8,overflow:"hidden"}}>
          <div style={{background:"linear-gradient(90deg,#ec4899,#a855f7)",height:"100%",width:`${progress+(100/QUESTIONS.length)}%`,borderRadius:50,transition:"width 0.5s ease"}}/>
        </div>
      </div>

      {/* Question */}
      <div style={{background:"white",borderRadius:24,padding:24,boxShadow:"0 8px 36px #f9a8d433",marginBottom:14}}>
        <div style={{fontSize:40,textAlign:"center",marginBottom:10}}>{q.scene}</div>
        <div style={{background:"#fdf2f8",borderRadius:14,padding:"14px 16px",marginBottom:6}}>
          <p style={{fontSize:17,fontWeight:600,color:"#831843",textAlign:"center",lineHeight:1.5}}>{q.situation}</p>
        </div>
        <p style={{fontSize:12,color:"#d4a0c0",textAlign:"center"}}>{q.hint}</p>
      </div>

      {/* Options */}
      {q.type === "grid" ? (
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
          {q.options.map(opt => (
            <button key={opt.value} className={`grid-opt${selected===opt.value?" sel":""}`} onClick={()=>handleSelect(opt)}>
              {opt.label}
            </button>
          ))}
        </div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {q.options.map((opt,i) => (
            <button key={opt.value} className={`opt${selected===opt.value?" sel":""}`}
              style={{animation:`slideUp 0.4s ease ${i*0.06}s both`}} onClick={()=>handleSelect(opt)}>
              <span style={{fontSize:26,flexShrink:0}}>{opt.emoji}</span>
              <span style={{fontSize:14,color:"#831843",lineHeight:1.5,flex:1}}>{opt.label}</span>
              {selected===opt.value && <span style={{color:"#ec4899",fontSize:18,flexShrink:0}}>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
function DashboardPage({ responses }) {
  const n = responses.length;

  const concerns = useMemo(() => {
    const map = {};
    responses.forEach(r => {
      [r.top_concern?.concern, r.secondary_concern?.concern].forEach(c => {
        if (c && c !== "none") map[c] = (map[c]||0)+1;
      });
    });
    return Object.entries(map).sort((a,b)=>b[1]-a[1]);
  }, [responses]);

  const topChannel = useMemo(() => topN(responses,"buy_channel"), [responses]);
  const topTrust   = useMemo(() => topN(responses,"trust_factor"), [responses]);
  const topAge     = useMemo(() => topN(responses,"owner_age",4), [responses]);
  const topSpend   = useMemo(() => topN(responses,"supplement_spend",4), [responses]);
  const topCatAge  = useMemo(() => topN(responses,"cat_age",4), [responses]);
  const topProvince= useMemo(() => topN(responses,"province",6), [responses]);

  const spendData  = [
    {label:"ไม่ซื้อเลย",value:count(responses,"supplement_spend","zero"),color:"#64748b"},
    {label:"<300฿",     value:count(responses,"supplement_spend","under300"),color:"#f59e0b"},
    {label:"300–800฿",  value:count(responses,"supplement_spend","300-800"),color:"#ec4899"},
    {label:">800฿",     value:count(responses,"supplement_spend","over800"),color:"#a855f7"},
  ].filter(d=>d.value>0);

  const insightText = useMemo(()=>{
    if(n===0) return "";
    const top = concerns[0];
    const topCh = topChannel[0];
    const topTr = topTrust[0];
    const zeroSpend = pct(count(responses,"supplement_spend","zero"),n);
    return `จากผู้ตอบ ${n} คน พบว่าปัญหาหลักที่กังวลมากที่สุดคือ "${CONCERN_INFO[top?.[0]]?.label||"-"}" (${top?.[1]||0} คน) ช่องทางซื้อยอดนิยมคือ ${CHANNEL_LABELS[topCh?.[0]]||"-"} และ ${zeroSpend}% ยังไม่ได้ซื้ออาหารเสริมเลย โดยสิ่งที่ทำให้ตัดสินใจซื้อมากที่สุดคือ ${TRUST_LABELS[topTr?.[0]]||"-"}`;
  },[responses]);

  if (n === 0) return (
    <div style={{maxWidth:700,margin:"80px auto",textAlign:"center",padding:24}}>
      <div style={{fontSize:60}}>📭</div>
      <p style={{color:"#64748b",marginTop:16,fontSize:16}}>ยังไม่มีข้อมูล ลองตอบแบบสอบถามก่อนนะ!</p>
    </div>
  );

  return (
    <div style={{maxWidth:900,margin:"0 auto",padding:"28px 16px",animation:"fadeIn 0.5s ease"}}>

      {/* Header */}
      <div style={{marginBottom:28}}>
        <h2 style={{fontFamily:"'Lilita One',cursive",fontSize:26,color:"#f1f5f9",marginBottom:6}}>📊 ผลการวิจัย</h2>
        <p style={{color:"#64748b",fontSize:14}}>ข้อมูลจาก <strong style={{color:"#ec4899"}}>{n} คน</strong> · อัปเดตแบบ real-time</p>
      </div>

      {/* AI Insight */}
      {insightText && (
        <div style={{background:"linear-gradient(135deg,#1e293b,#2d1b4e)",border:"1px solid #7c3aed44",borderRadius:20,padding:20,marginBottom:24,borderLeft:"4px solid #a855f7"}}>
          <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
            <span style={{fontSize:24,flexShrink:0}}>🔍</span>
            <div>
              <p style={{fontSize:12,color:"#a78bfa",fontWeight:600,marginBottom:6,letterSpacing:1}}>INSIGHT สรุป</p>
              <p style={{fontSize:14,color:"#cbd5e1",lineHeight:1.8}}>{insightText}</p>
            </div>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:24}}>
        {[
          { label:"ผู้ตอบทั้งหมด", value:n, icon:"👥", color:"#ec4899" },
          { label:"กังวลปัญหาขน/ผิว", value:`${pct(count(responses,"top_concern.value","coat")||concerns.find(c=>c[0]==="coat")?.[1]||0,n)}%`, icon:"✨", color:"#f59e0b" },
          { label:"ยังไม่ซื้ออาหารเสริม", value:`${pct(count(responses,"supplement_spend","zero"),n)}%`, icon:"🛒", color:"#64748b" },
          { label:"จ่ายมากกว่า 800฿/เดือน", value:`${pct(count(responses,"supplement_spend","over800"),n)}%`, icon:"💰", color:"#10b981" },
        ].map((k,i)=>(
          <div key={i} className="kpi" style={{position:"relative",overflow:"hidden",animation:`slideUp 0.4s ease ${i*0.08}s both`}}>
            <div style={{position:"absolute",top:0,left:0,right:0,height:3,background:k.color}}/>
            <div style={{fontSize:28,marginBottom:8}}>{k.icon}</div>
            <div style={{fontSize:11,color:"#64748b",letterSpacing:1,marginBottom:4}}>{k.label.toUpperCase()}</div>
            <div style={{fontSize:22,fontWeight:700,color:k.color,fontFamily:"'Mitr',sans-serif"}}>{k.value}</div>
          </div>
        ))}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}}>
        {/* Top concerns */}
        <div className="card-d" style={{gridColumn:"1/-1"}}>
          <h3 style={{fontSize:14,color:"#f1f5f9",fontWeight:600,marginBottom:16}}>🏆 ปัญหาที่เจ้าของแมวกังวลมากที่สุด</h3>
          {concerns.slice(0,6).map(([c,v],i)=>{
            const info = CONCERN_INFO[c]; if(!info) return null;
            return <HBar key={c} label={info.label} emoji={info.emoji} value={v} max={concerns[0][1]} color={info.color}/>;
          })}
        </div>

        {/* Channel */}
        <div className="card-d">
          <h3 style={{fontSize:14,color:"#f1f5f9",fontWeight:600,marginBottom:16}}>🛒 ช่องทางซื้ออาหารเสริม</h3>
          {topChannel.map(([ch,v])=>(
            <HBar key={ch} label={CHANNEL_LABELS[ch]||ch} emoji="📦" value={v} max={topChannel[0][1]} color="#06b6d4"/>
          ))}
        </div>

        {/* Trust */}
        <div className="card-d">
          <h3 style={{fontSize:14,color:"#f1f5f9",fontWeight:600,marginBottom:16}}>🤝 ปัจจัยที่ทำให้ตัดสินใจซื้อ</h3>
          {topTrust.map(([t,v])=>(
            <HBar key={t} label={TRUST_LABELS[t]||t} emoji="⭐" value={v} max={topTrust[0][1]} color="#f59e0b"/>
          ))}
        </div>

        {/* Spend donut + breakdown */}
        <div className="card-d">
          <h3 style={{fontSize:14,color:"#f1f5f9",fontWeight:600,marginBottom:14}}>💊 งบอาหารเสริม/เดือน</h3>
          <div style={{display:"flex",alignItems:"center",gap:16,flexWrap:"wrap"}}>
            <DonutSlice data={spendData} total={n}/>
            <div style={{flex:1}}>
              {spendData.map(d=>(
                <div key={d.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <span style={{display:"flex",alignItems:"center",gap:6,fontSize:13,color:"#cbd5e1"}}>
                    <span style={{width:10,height:10,borderRadius:50,background:d.color,display:"inline-block"}}/>
                    {d.label}
                  </span>
                  <span style={{fontSize:13,color:d.color,fontWeight:700}}>{pct(d.value,n)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Owner age */}
        <div className="card-d">
          <h3 style={{fontSize:14,color:"#f1f5f9",fontWeight:600,marginBottom:16}}>👤 อายุเจ้าของ</h3>
          {topAge.map(([a,v])=>(
            <HBar key={a} label={AGE_LABELS[a]||a} emoji="🎂" value={v} max={topAge[0][1]} color="#a855f7"/>
          ))}
        </div>

        {/* Cat age */}
        <div className="card-d">
          <h3 style={{fontSize:14,color:"#f1f5f9",fontWeight:600,marginBottom:16}}>🐱 อายุน้องแมว</h3>
          {topCatAge.map(([a,v])=>(
            <HBar key={a} label={CAT_AGE_LABELS[a]||a} emoji="🐾" value={v} max={topCatAge[0][1]} color="#ec4899"/>
          ))}
        </div>

        {/* Province */}
        <div className="card-d" style={{gridColumn:"1/-1"}}>
          <h3 style={{fontSize:14,color:"#f1f5f9",fontWeight:600,marginBottom:16}}>📍 จังหวัดที่มีผู้ตอบมากที่สุด</h3>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(120px,1fr))",gap:10}}>
            {topProvince.map(([p,v],i)=>(
              <div key={p} style={{background:"#0f172a",borderRadius:12,padding:"12px 14px",border:`1px solid ${i===0?"#ec489944":"#1e293b"}`,animation:`slideUp 0.4s ease ${i*0.06}s both`}}>
                <div style={{fontSize:11,color:"#64748b",marginBottom:4}}>#{i+1}</div>
                <div style={{fontSize:13,color:"#e2e8f0",fontWeight:600,marginBottom:4}}>{p}</div>
                <div style={{fontSize:18,fontWeight:700,color:i===0?"#ec4899":"#94a3b8"}}>{v} <span style={{fontSize:11,fontWeight:400,color:"#475569"}}>คน</span></div>
              </div>
            ))}
          </div>
        </div>

        {/* Product opportunity */}
        <div className="card-d" style={{gridColumn:"1/-1",background:"linear-gradient(135deg,#0f172a,#1a1035)",border:"1px solid #7c3aed44"}}>
          <h3 style={{fontSize:14,color:"#a78bfa",fontWeight:600,marginBottom:16}}>💡 โอกาสพัฒนาโปรดักส์ (จากข้อมูลจริง)</h3>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:12}}>
            {concerns.slice(0,4).map(([c,v],i)=>{
              const info = CONCERN_INFO[c]; if(!info) return null;
              const labels = ["สูงมาก 🔥","สูง ⚡","ปานกลาง 📈","น่าสนใจ 👀"];
              const colors = ["#ef4444","#f59e0b","#10b981","#06b6d4"];
              return (
                <div key={c} style={{background:"#0f172a",borderRadius:14,padding:16,border:`1px solid ${info.color}33`}}>
                  <div style={{fontSize:28,marginBottom:8}}>{info.emoji}</div>
                  <div style={{fontSize:13,color:"#f1f5f9",fontWeight:600,marginBottom:4}}>{info.label}</div>
                  <div style={{fontSize:11,color:colors[i],fontWeight:600,marginBottom:8}}>{labels[i]}</div>
                  <span className="pill" style={{background:info.color+"22",color:info.color}}>{v} คนกังวล · {pct(v,n*1.5)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p style={{textAlign:"center",fontSize:11,color:"#334155",marginTop:8}}>ข้อมูลอัปเดตอัตโนมัติทุกครั้งที่มีคนตอบ · เก็บไว้ใน browser นี้</p>
    </div>
  );
}