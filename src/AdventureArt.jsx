import React from 'react';

// Original vector artwork: the two familiar legends, not borrowed game characters.
export function HeroPortrait({ name = 'Pavel', className = '' }) {
  const sid = name.toLowerCase().includes('sid');
  return <svg className={`hero-portrait ${className}`} width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="47" fill={sid ? '#b9e9f7' : '#ffe5a3'} />
    <path d="M13 100Q12 69 38 67L62 67Q88 69 88 100" fill={sid ? '#f6f4df' : '#304c52'} stroke="#263b44" strokeWidth="3" />
    <path d="m35 69 15 20 17-20" fill={sid ? '#f4ba55' : '#eab64c'} stroke="#263b44" strokeWidth="3" />
    <path d="M39 60v14q10 12 22 0V60" fill={sid ? '#c68d66' : '#d5a57b'} stroke="#263b44" strokeWidth="2" />
    <ellipse cx="50" cy="44" rx="24" ry="29" fill={sid ? '#dfa97b' : '#edc39a'} stroke="#263b44" strokeWidth="3" />
    <path d="m47 45-3 9 8 1" fill="none" stroke="#ad7857" strokeWidth="2" strokeLinecap="round" />
    {sid ? <>
      <path d="M25 31Q22 7 51 7T77 32" fill="#d95648" stroke="#263b44" strokeWidth="3" />
      <rect x="22" y="25" width="57" height="13" rx="5" fill="#e96a52" stroke="#263b44" strokeWidth="3" />
      <path d="m51 13 2 4 4 1-4 2-2 4-2-4-4-2 4-1Z" fill="#ffde8d" />
      <g fill="none" stroke="#263b44" strokeWidth="2.5"><rect x="28" y="41" width="18" height="12" rx="4"/><rect x="54" y="41" width="18" height="12" rx="4"/><path d="M46 45h8"/></g>
      <circle cx="37" cy="47" r="2.5" fill="#263b44"/><circle cx="63" cy="47" r="2.5" fill="#263b44"/>
      <path d="M39 60q11 15 23 0Z" fill="#263b44"/><path d="M42 61h17" stroke="white" strokeWidth="4"/>
      <path d="M15 90 30 73m55 17L72 73" stroke="#cad9cf" strokeWidth="6"/>
    </> : <>
      <path d="m25 31 6-21q19-7 39 0l5 21" fill="#304c52" stroke="#263b44" strokeWidth="3"/>
      <path d="M16 30q34-9 68 0l-3 8q-31-6-62 0Z" fill="#456168" stroke="#263b44" strokeWidth="3"/>
      <path d="M28 42h18v11H30Zm26 0h18l-2 11H54Z" fill="#263b44"/><path d="M45 45h10" stroke="#263b44" strokeWidth="3"/>
      <path d="M29 55q4 21 21 21t22-21l-7 6-15 2-14-2Z" fill="#674d3b"/>
      <path d="M42 61q8 5 16-1" stroke="#fff3d5" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M20 94 34 76m46 18L65 76" stroke="#dca54a" strokeWidth="4"/>
      <path d="M49 91c-11-8-14 8-3 8h8c11 0 8-16-5-8" fill="#ffe5a3"/>
    </>}
  </svg>;
}

function Cloud({ x, y, scale = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} fill="#fffcdf"><path d="M0 26Q-8 6 15 6Q24-17 44 0Q65-9 70 13Q95 11 91 29Z"/><path d="M7 28h75" stroke="#d2e9d5" strokeWidth="4" strokeLinecap="round"/></g>;
}
function Tree({ x, y, scale = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="#335957" strokeWidth="3" strokeLinejoin="round"><path d="M-5 0v-49h10V0" fill="#bb7951"/><path d="m0-115-30 48h14l-26 40h84L16-67h14Z" fill="#4e9e75"/><path d="m0-115 7 48H0l9 40h33L16-67h14Z" fill="#347e65"/></g>;
}
function Castle({ x, y, ice = false }) {
  const wall=ice?'#d3f1ef':'#ffdb96', roof=ice?'#5ca7c6':'#d8704f';
  return <g transform={`translate(${x} ${y})`} stroke="#335957" strokeWidth="3" strokeLinejoin="round">
    <path d="M-45 0v-75h90V0" fill={wall}/><path d="M-57-75h114l-12-12h-90Z" fill={roof}/>
    <path d="M-54 0v-102h22V0m64 0v-102h22V0" fill={wall}/>
    <path d="m-62-102 19-31 19 31Zm86 0 19-31 19 31Z" fill={roof}/>
    <path d="M-13 0v-27q13-22 26 0V0" fill="#47786d"/>
    <path d="M-43-112v-49m86 49v-49" fill="none"/>
    <path d="M-42-161v22l31-11Zm85 0v22l31-11Z" fill={ice?'#fff1bb':'#ed9676'}/>
    <path d="M-5-68v13H5v-13q-5-6-10 0" fill="#47786d"/>
    {ice&&<path d="m-55-77 9 15 6-15 10 12 5-12h24l8 13 8-13h24l6 13 9-13" fill="#f7ffed" stroke="none"/>}
  </g>;
}

export function AdventureWorld() {
  return <svg className="adventure-world" viewBox="0 0 640 580" role="img" aria-label="Pavel’s sunny castle and Sid’s snowy castle, joined by a little Briscola island">
    <defs>
      <linearGradient id="world-sky" x2="0" y2="1"><stop stopColor="#a7dce2"/><stop offset="1" stopColor="#eef1c9"/></linearGradient>
      <linearGradient id="world-water" x2="0" y2="1"><stop stopColor="#82c7bf"/><stop offset="1" stopColor="#4c9eaa"/></linearGradient>
    </defs>
    <rect width="640" height="580" rx="32" fill="url(#world-sky)"/>
    <circle cx="470" cy="100" r="43" fill="#ffec9f"/><circle cx="470" cy="100" r="57" fill="none" stroke="#ffefb3" strokeWidth="2"/>
    <g className="world-clouds"><Cloud x={25} y={78} scale={1.1}/><Cloud x={305} y={47} scale={.75}/><Cloud x={520} y={160}/></g>
    <path d="m0 300 116-129 100 121L349 133 146 296Zm287-36 147-102 121 112 85-52v168H0V300Z" fill="#80b2ac" opacity=".45"/>
    <path d="m282 252 67-119 50 94-38-15-19 18-11-31Z" fill="#f7f6d9" opacity=".8"/>
    <path d="M0 341q122-50 270-4t370-7v250H0Z" fill="url(#world-water)"/>
    <g stroke="#d4eee1" strokeWidth="3" strokeLinecap="round" opacity=".6"><path d="M23 430h75m409 36h75M52 478h45m-4-91h38m377 146h63M250 563h80m205-182h60"/></g>
    <path d="m117 303 116 31 88 86 118-95 75-12" fill="none" stroke="#395957" strokeWidth="23" strokeLinecap="round"/>
    <path d="m117 303 116 31 88 86 118-95 75-12" fill="none" stroke="#e1b076" strokeWidth="17" strokeDasharray="4 3"/>
    <g stroke="#335957" strokeWidth="3" strokeLinejoin="round">
      <path d="m32 307 29 62 121 21 64-54-30-41Z" fill="#b88257"/><path d="m32 307 48 11 11 52 30-43 30 54 30-47 65 2" fill="#d6a775"/>
      <ellipse cx="139" cy="300" rx="111" ry="44" fill="#88ba78"/><path d="M49 305q91 40 179-2" fill="none" stroke="#badb8d" strokeWidth="7"/>
      <path d="m399 305 20 62 122 25 69-60-21-39Z" fill="#6d9d9b"/><path d="m419 322 31 45 32-38 21 55 25-48 36 12 23-32" fill="#a0c4b8"/>
      <ellipse cx="506" cy="299" rx="107" ry="43" fill="#e3f4e5"/>
    </g>
    <Tree x={57} y={294} scale={.55}/><Tree x={205} y={286} scale={.7}/><Tree x={581} y={285} scale={.8}/>
    <Castle x={133} y={299}/><Castle x={500} y={298} ice/>
    <g fill="#fff9df" stroke="#335957" strokeWidth="2"><rect x="79" y="316" width="110" height="25" rx="8"/><rect x="447" y="316" width="110" height="25" rx="8"/></g>
    <g fill="#335957" fontFamily="'DM Sans',sans-serif" fontWeight="800" fontSize="10" textAnchor="middle" letterSpacing="1"><text x="134" y="333">EL DIABLO</text><text x="502" y="333">MR. FREEZE</text></g>
    <ellipse cx="320" cy="493" rx="148" ry="34" fill="#337d89" opacity=".25"/>
    <path d="M170 426q150-65 300 0l-35 67q-115 52-231-2Z" fill="#b98659" stroke="#335957" strokeWidth="4"/>
    <path d="m209 455 26 46 28-33 25 40 33-32 32 31 29-42 29 21 27-48" fill="#d5ab72"/>
    <ellipse cx="320" cy="426" rx="152" ry="61" fill="#9ac977" stroke="#335957" strokeWidth="4"/>
    <ellipse cx="320" cy="421" rx="132" ry="46" fill="#bbdc8b"/>
    <g className="island-coins" fill="#ffce5c" stroke="#a7773c" strokeWidth="2"><ellipse cx="274" cy="355" rx="8" ry="11"/><ellipse cx="320" cy="337" rx="8" ry="11"/><ellipse cx="366" cy="355" rx="8" ry="11"/><path d="M274 349v12m46-30v12m46 6v12"/></g>
    <g stroke="#335957" strokeWidth="3"><path d="M268 430v22m104-22v22" strokeWidth="8"/><ellipse cx="320" cy="416" rx="77" ry="29" fill="#dda863"/><ellipse cx="320" cy="410" rx="77" ry="29" fill="#f1c67d"/><ellipse cx="320" cy="408" rx="64" ry="22" fill="#428f80"/></g>
    <g transform="translate(210 344) scale(.8)"><HeroPortrait name="Pavel"/></g>
    <g transform="translate(350 344) scale(.8)"><HeroPortrait name="Sid"/></g>
    <g transform="translate(298 393) rotate(-12)" stroke="#335957" strokeWidth="2"><rect width="22" height="31" rx="3" fill="#fff9e4"/><text x="5" y="20" fontSize="18" fill="#202020" stroke="none">♠</text></g>
    <g transform="translate(328 394) rotate(12)" stroke="#335957" strokeWidth="2"><rect width="22" height="31" rx="3" fill="#fff9e4"/><text x="5" y="20" fontSize="18" fill="#b33337" stroke="none">♥</text></g>
    <g fill="#fff2ad"><path d="m209 412 3 6 7 1-6 4 2 7-6-4-6 4 2-7-5-4 7-1Z"/><path d="m426 443 3 6 7 1-6 4 2 7-6-4-6 4 2-7-5-4 7-1Z"/></g>
    <text x="320" y="549" textAnchor="middle" fill="#fff9dc" fontFamily="'DM Sans',sans-serif" fontWeight="800" fontSize="11" letterSpacing="3">TWO HEROES. ONE MORE HAND.</text>
  </svg>;
}

export function WorldBackdrop() {
  return <div className="world-backdrop" aria-hidden="true"><svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
    <g fill="#fff9dd" opacity=".8"><path d="M55 210q-20-42 24-42 10-45 55-22 34-14 45 24 40-7 38 40Z"/><path d="M1140 137q-10-34 21-34 8-38 49-17 34-12 40 21 43 0 36 30Z"/><circle cx="1230" cy="310" r="58" fill="#ffe6a1"/></g>
    <path d="M0 663 139 470 281 645 412 519 668 758 920 560 1076 682 1291 481 1440 663V900H0Z" fill="#73b9b0" opacity=".32"/>
    <path d="M0 760Q201 591 429 788t491 13 520-49v148H0Z" fill="#94bf91" opacity=".5"/>
    <path d="M0 842q223-92 461 14t496-25 483 25v44H0Z" fill="#548f78" opacity=".45"/>
    <Tree x={47} y={867} scale={1.25}/><Tree x={1384} y={870} scale={1.55}/><Tree x={1321} y={900} scale={.9}/>
  </svg></div>;
}
