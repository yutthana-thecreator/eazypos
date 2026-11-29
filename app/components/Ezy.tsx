// น้อง Ezy — มาสคอตประจำ EzyPOS (เพื่อนช่วยดูแลร้าน)
// วาดเป็น SVG ไล่เฉดให้มีมิติ ตามแบบตัวละคร 3D ที่เจ้าของเลือก (หัวจอสีมินต์ หูฟัง เสาอากาศเหลือง ป้ายถุงช้อปปิ้งที่อก)
// มีไฟล์ภาพ 3D จริงเมื่อไหร่: วางที่ public/ezy/<mood>.png (พื้นโปร่งใส) แล้วใส่ path ใน IMG ด้านล่าง — ทุกจุดที่ใช้จะเปลี่ยนตามทันที
export type EzyMood = "hello" | "happy" | "worried" | "saved" | "sleepy";

const IMG: Record<EzyMood, string | null> = { hello: null, happy: null, worried: null, saved: null, sleepy: null };

export function EzyAvatar({ mood = "hello", size = 64, bob = false }: { mood?: EzyMood; size?: number; bob?: boolean }) {
  const cls = "ezy-av" + (bob ? " bob" : "");
  const img = IMG[mood];
  // eslint-disable-next-line @next/next/no-img-element
  if (img) return <img className={cls} src={img} width={size} height={size} alt="" aria-hidden="true" />;
  const id = "ezy-" + mood;
  const eyesClosed = mood === "sleepy";
  return (
    <svg className={cls} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id + "-b"} cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#a6ecd2" />
          <stop offset=".55" stopColor="#62c9a5" />
          <stop offset="1" stopColor="#3f9e7f" />
        </radialGradient>
        <linearGradient id={id + "-f"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf7" />
          <stop offset="1" stopColor="#f1ece0" />
        </linearGradient>
        <radialGradient id={id + "-y"} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="1" stopColor="#f2b93b" />
        </radialGradient>
      </defs>
      {/* เงาพื้น */}
      <ellipse cx="60" cy="113" rx="26" ry="4.5" fill="#18322b" opacity=".12" />
      {/* แขน */}
      {mood === "hello" && <><path d="M33 80 Q22 74 20 60" stroke="#3f9e7f" strokeWidth="8" strokeLinecap="round" fill="none" /><path d="M87 80 Q99 70 101 56" stroke="#3f9e7f" strokeWidth="8" strokeLinecap="round" fill="none" /><circle cx="101" cy="53" r="6.5" fill={`url(#${id}-b)`} /><circle cx="20" cy="58" r="6" fill={`url(#${id}-b)`} /></>}
      {mood === "happy" && <><path d="M33 80 Q20 68 19 50" stroke="#3f9e7f" strokeWidth="8" strokeLinecap="round" fill="none" /><path d="M87 80 Q100 68 101 50" stroke="#3f9e7f" strokeWidth="8" strokeLinecap="round" fill="none" /><circle cx="19" cy="47" r="6.5" fill={`url(#${id}-b)`} /><circle cx="101" cy="47" r="6.5" fill={`url(#${id}-b)`} /></>}
      {(mood === "worried" || mood === "sleepy" || mood === "saved") && <><path d="M33 82 Q24 90 28 98" stroke="#3f9e7f" strokeWidth="8" strokeLinecap="round" fill="none" /><path d="M87 82 Q96 90 92 98" stroke="#3f9e7f" strokeWidth="8" strokeLinecap="round" fill="none" /></>}
      {/* ตัว */}
      <rect x="35" y="72" width="50" height="36" rx="17" fill={`url(#${id}-b)`} />
      <rect x="51" y="83" width="18" height="15" rx="4" fill="#286b59" />
      <path d="M55 83 q5 -7 10 0" stroke="#286b59" strokeWidth="2.6" fill="none" />
      <circle cx="60" cy="90" r="2.2" fill="#ffd66b" />
      {/* เสาอากาศ */}
      <path d="M60 22 V12" stroke="#3f9e7f" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="60" cy="10" r="6" fill={`url(#${id}-y)`} />
      {/* หูฟัง */}
      <rect x="15" y="37" width="12" height="24" rx="6" fill="#286b59" />
      <rect x="93" y="37" width="12" height="24" rx="6" fill="#286b59" />
      {/* หัว */}
      <rect x="22" y="20" width="76" height="60" rx="24" fill={`url(#${id}-b)`} />
      <ellipse cx="44" cy="28" rx="14" ry="5" fill="#ffffff" opacity=".35" />
      {/* หน้าจอ */}
      <rect x="31" y="31" width="58" height="40" rx="16" fill={`url(#${id}-f)`} />
      {/* ตา */}
      {eyesClosed ? (
        <><path d="M43 50 q5 4 10 0" stroke="#18322b" strokeWidth="3" strokeLinecap="round" fill="none" /><path d="M67 50 q5 4 10 0" stroke="#18322b" strokeWidth="3" strokeLinecap="round" fill="none" /></>
      ) : mood === "saved" ? (
        <><ellipse cx="48" cy="48" rx="4.6" ry="5.6" fill="#18322b" /><circle cx="49.6" cy="46.2" r="1.6" fill="#fff" /><path d="M67 49 q5 -5 10 0" stroke="#18322b" strokeWidth="3" strokeLinecap="round" fill="none" /></>
      ) : (
        <><ellipse cx="48" cy="48" rx="4.6" ry={mood === "happy" ? 5.8 : 5.4} fill="#18322b" /><ellipse cx="72" cy="48" rx="4.6" ry={mood === "happy" ? 5.8 : 5.4} fill="#18322b" /><circle cx="49.6" cy="46.2" r="1.6" fill="#fff" /><circle cx="73.6" cy="46.2" r="1.6" fill="#fff" /></>
      )}
      {mood === "worried" && <><path d="M42 39 l9 3" stroke="#18322b" strokeWidth="2.4" strokeLinecap="round" /><path d="M78 39 l-9 3" stroke="#18322b" strokeWidth="2.4" strokeLinecap="round" /></>}
      {/* แก้ม */}
      <ellipse cx="40" cy="58" rx="5" ry="3" fill="#ffb58f" opacity=".85" />
      <ellipse cx="80" cy="58" rx="5" ry="3" fill="#ffb58f" opacity=".85" />
      {/* ปาก */}
      {mood === "worried" ? <path d="M54 62 q6 -4 12 0" stroke="#18322b" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        : mood === "sleepy" ? <ellipse cx="60" cy="61" rx="3.4" ry="2.8" fill="#18322b" />
        : mood === "happy" ? <path d="M51 57 q9 11 18 0 z" fill="#18322b" />
        : <path d="M53 58 q7 7 14 0" stroke="#18322b" strokeWidth="2.8" strokeLinecap="round" fill="none" />}
      {/* ของประกอบตามอารมณ์ */}
      {mood === "worried" && <><rect x="82" y="86" width="22" height="18" rx="3" fill="#e0b57c" /><path d="M82 92 h22" stroke="#c99a5c" strokeWidth="2" /><path d="M93 86 v6" stroke="#c99a5c" strokeWidth="2" /><path d="M95 26 q4 6 0 9 q-4 -3 0 -9z" fill="#7cc3f0" /></>}
      {mood === "happy" && <><path d="M12 22 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#ffd66b" /><path d="M106 18 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#ffb58f" /><circle cx="100" cy="34" r="2.4" fill="#62c9a5" /></>}
      {mood === "saved" && <path d="M98 20 c-4 -6 -12 -1 -7 5 l7 7 7 -7 c5 -6 -3 -11 -7 -5z" fill="#62c9a5" stroke="#286b59" strokeWidth="1.5" />}
      {mood === "sleepy" && <><path d="M101 14 a10 10 0 1 0 8 15 a8 8 0 1 1 -8 -15z" fill="#ffd66b" /><text x="88" y="44" fontSize="11" fontWeight="700" fill="#286b59" fontFamily="sans-serif">z</text><text x="95" y="36" fontSize="8" fontWeight="700" fill="#286b59" fontFamily="sans-serif">z</text></>}
      {mood === "hello" && <path d="M106 40 q4 3 3 8 M110 37 q5 4 4 11" stroke="#ffd66b" strokeWidth="2.4" strokeLinecap="round" fill="none" />}
    </svg>
  );
}

/** น้อง Ezy + กล่องข้อความ · tone: ปกติ / happy (เขียว) / warn (เหลือง) */
export default function Ezy({ mood = "hello", size = 56, tone, col, bob = true, children }: { mood?: EzyMood; size?: number; tone?: "happy" | "warn"; col?: boolean; bob?: boolean; children: React.ReactNode }) {
  return (
    <div className={"ezy" + (tone ? " " + tone : "") + (col ? " col" : "")} role="status">
      <EzyAvatar mood={mood} size={size} bob={bob} />
      <div className="ezy-bubble">{children}</div>
    </div>
  );
}
