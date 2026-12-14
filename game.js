"use strict";

const LEVELS = [
  { title: "The flower garden", time: 180, palette: ["#d8e6d1", "#f0d7bf", "#b8c9a9"], type: "garden",
    differences: [{ x: 178, y: 391 }, { x: 437, y: 290 }, { x: 655, y: 416 }, { x: 787, y: 280 }, { x: 302, y: 480 }] },
  { title: "A quiet little cafe", time: 180, palette: ["#eed9c5", "#c5d3c4", "#c68e6d"], type: "cafe",
    differences: [{ x: 184, y: 367 }, { x: 390, y: 220 }, { x: 586, y: 395 }, { x: 771, y: 281 }, { x: 849, y: 475 }] },
  { title: "Somewhere by the sea", time: 180, palette: ["#c9e2e5", "#f1d5ad", "#77a7ae"], type: "coast",
  differences: [{ x: 293, y: 356 }, { x: 505, y: 205 }, { x: 674, y: 420 }, { x: 796, y: 472 }, { x: 144, y: 191 }] },
  { title: "The artist's studio", time: 180, palette: ["#dcd5e5", "#e7d4be", "#9d8d9e"], type: "studio",
    differences: [{ x: 196, y: 297 }, { x: 455, y: 206 }, { x: 665, y: 365 }, { x: 781, y: 429 }, { x: 885, y: 254 }] },
  { title: "The night market", time: 180, palette: ["#e8c99e", "#c28b72", "#6f7a68"], type: "market",
    differences: [{ x: 182, y: 219 }, { x: 429, y: 211 }, { x: 622, y: 407 }, { x: 828, y: 168 }, { x: 822, y: 435 }] },
];

const STORE_KEY = "little-details-save-v1";
const HINTS_PER_ROUND = 3;
const POINTS_PER_FIND = 100;
const HINT_COST = 50;
const state = {
  level: 0,
  found: new Set(),
  score: 0,
  seconds: 0,
  hints: HINTS_PER_ROUND,
  running: false,
  paused: false,
  finished: false,
  hintIndex: -1,
  muted: false,
  highScore: 0,
  bestByLevel: {},
  toastTimeout: null,
  tickHandle: null,
};

const $ = (selector) => document.querySelector(selector);
const elements = {
  levelPicker: $("#level-picker"),
  kicker: $("#scene-kicker"),
  title: $("#scene-title"),
  found: $("#found-count"),
  remaining: $("#remaining-count"),
  timer: $("#timer"),
  timerPill: $("#timer-pill"),
  score: $("#score"),
  best: $("#best-score"),
  progress: $("#progress-fill"),
  leftImage: $("#image-left"),
  rightImage: $("#image-right"),
  leftMarkers: $("#markers-left"),
  rightMarkers: $("#markers-right"),
  pauseVeil: $("#pause-veil"),
  resultVeil: $("#result-veil"),
  hintCount: $("#hint-count"),
  hintButton: $("#hint-button"),
  pauseButton: $("#pause-button"),
  toast: $("#toast"),
};

function loadSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    if (Number.isFinite(saved.highScore) && saved.highScore >= 0) state.highScore = saved.highScore;
    if (saved.bestByLevel && typeof saved.bestByLevel === "object" && !Array.isArray(saved.bestByLevel)) {
      state.bestByLevel = saved.bestByLevel;
    }
    state.muted = saved.muted === true;
  } catch (error) {
    console.warn("Could not read saved game progress.", error);
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      highScore: state.highScore,
      bestByLevel: state.bestByLevel,
      muted: state.muted,
    }));
  } catch (error) {
    console.warn("Could not save game progress.", error);
    showToast("Progress couldn't be saved on this device.");
  }
}

function svgWrap(content, sky, ground, accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" role="img">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="#f8ead2"/></linearGradient>
      <linearGradient id="ground" x2="0" y2="1"><stop stop-color="${ground}"/><stop offset="1" stop-color="${accent}"/></linearGradient>
      <pattern id="grain" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="4" cy="8" r="1" fill="#fff" opacity=".22"/><circle cx="20" cy="25" r=".8" fill="#5c5b4b" opacity=".08"/></pattern>
    </defs>
    <rect width="1000" height="600" fill="url(#sky)"/>
    <path d="M0 355 Q190 295 360 354 T700 345 T1000 330 V600 H0Z" fill="${accent}" opacity=".28"/>
    <path d="M0 425 Q195 365 390 423 T760 414 T1000 397 V600 H0Z" fill="url(#ground)"/>
    <rect width="1000" height="600" fill="url(#grain)" opacity=".8"/>
    ${content}
  </svg>`;
}

function gardenScene(right) {
  const flowers = right ? "#e39481" : "#f0a2a3";
  const butterfly = right ? "#f3c878" : "#91a4c5";
  const spout = right ? "M635 417 L609 388 L580 388" : "M635 417 L603 384 L566 384";
  return svgWrap(`
    <circle cx="835" cy="100" r="42" fill="#f3ce86" opacity=".92"/><circle cx="835" cy="100" r="53" fill="#f3ce86" opacity=".12"/>
    <path d="M0 320 Q110 240 232 322 T470 316 T700 313 T1000 298" fill="none" stroke="#79986f" stroke-width="16" opacity=".55"/>
    <g fill="#7f9a70"><ellipse cx="92" cy="315" rx="60" ry="36"/><ellipse cx="218" cy="302" rx="70" ry="43"/><ellipse cx="380" cy="326" rx="87" ry="42"/><ellipse cx="887" cy="304" rx="92" ry="43"/></g>
    <path d="M112 600 Q160 485 128 345 M820 600 Q770 480 855 335" fill="none" stroke="#66835f" stroke-width="12"/>
    <g fill="#e2bba0"><ellipse cx="157" cy="375" rx="29" ry="10" transform="rotate(-28 157 375)"/><ellipse cx="190" cy="353" rx="30" ry="10" transform="rotate(22 190 353)"/><ellipse cx="232" cy="376" rx="28" ry="10" transform="rotate(-10 232 376)"/></g>
    <g transform="translate(178 390)"><path d="M0 8V86" stroke="#647d59" stroke-width="7"/><path d="M0 53 Q-32 31 -44 52 Q-19 69 0 62 M0 67 Q27 44 43 58 Q23 80 0 76" fill="#83a171"/><g fill="${flowers}"><ellipse cx="0" cy="-19" rx="12" ry="24"/><ellipse cx="-18" cy="-4" rx="12" ry="22" transform="rotate(-55 -18 -4)"/><ellipse cx="18" cy="-4" rx="12" ry="22" transform="rotate(55 18 -4)"/><ellipse cx="-12" cy="10" rx="11" ry="20" transform="rotate(-115 -12 10)"/><ellipse cx="12" cy="10" rx="11" ry="20" transform="rotate(115 12 10)"/>${right ? "" : '<ellipse cx="0" cy="14" rx="10" ry="17"/>'}</g><circle cy="0" r="10" fill="#e9c66e"/></g>
    <g transform="translate(437 290)" fill="${butterfly}" stroke="#6c6858" stroke-width="2"><ellipse cx="-11" cy="-8" rx="13" ry="19" transform="rotate(-25 -11 -8)"/><ellipse cx="11" cy="-8" rx="13" ry="19" transform="rotate(25 11 -8)"/><ellipse cx="-8" cy="11" rx="8" ry="11"/><ellipse cx="8" cy="11" rx="8" ry="11"/><path d="M0 -17V23" stroke="#55574c" stroke-width="4"/><path d="M-1 -16 Q-9 -28 -15 -25 M1 -16 Q9 -28 15 -25" fill="none"/></g>
    <g transform="translate(655 416)"><path d="M-40 0 Q-44 66 -31 74 H28 Q41 63 36 0Z" fill="#9ba998" stroke="#627266" stroke-width="5"/><path d="M${right ? "35 2 Q63 -10 69 -30" : "35 2 Q72 -3 87 -31"}" fill="none" stroke="#627266" stroke-width="11" stroke-linecap="round"/><path d="M-22 1V-10 Q-22 -35 0 -35 Q22 -35 22 -10V1" fill="none" stroke="#627266" stroke-width="7"/><path d="M-25 43H21" stroke="#dce2d5" stroke-width="4" opacity=".7"/></g>
    <path d="M735 285 Q770 247 808 273 Q830 286 844 273 Q865 254 894 276" fill="none" stroke="#fff9eb" stroke-width="18" stroke-linecap="round"/>
    ${right ? '<circle cx="861" cy="267" r="5" fill="#fff9eb"/>' : ""}
    <g transform="translate(302 480)"><path d="M-34 40 Q-40 1 -21 -16 Q0 -42 23 -16 Q43 2 34 40Z" fill="#c47d5d"/><path d="M-34 40 Q-40 1 -21 -16 Q0 -42 23 -16 Q43 2 34 40Z" fill="none" stroke="#965e4a" stroke-width="5"/><path d="${right ? "M-25 7l7 4m15-22 4 8" : "M-25 7l7 4m15-22 4 8m16 14 8 4"}" stroke="#f3d9b4" stroke-width="5" stroke-linecap="round"/><ellipse cy="40" rx="39" ry="9" fill="#edddbd"/></g>
    <g fill="#f4ead1" opacity=".65"><circle cx="75" cy="470" r="4"/><circle cx="515" cy="520" r="5"/><circle cx="930" cy="500" r="4"/></g>
  `, "#dce9d5", "#b8ca9e", "#d4dfb6");
}

function cafeScene(right) {
  return svgWrap(`
    <rect x="50" y="52" width="900" height="365" rx="15" fill="#f5e8d6" stroke="#9e8c76" stroke-width="10"/>
    <path d="M75 82H925V395H75Z" fill="#d9e5d8"/>
    <path d="M500 82V395M75 238H925" stroke="#a99b85" stroke-width="9"/>
    <path d="M85 292 Q235 255 376 292V395H85Z" fill="#f0c99e" opacity=".65"/>
    <g transform="translate(390 220)"><circle r="53" fill="#fff2d6" stroke="#896e59" stroke-width="7"/><circle r="5" fill="#896e59"/><path d="M0 0V-30 M0 0L${right ? "28" : "35"} 14" stroke="#816e58" stroke-width="5" stroke-linecap="round"/><path d="M0-40V-33 M40 0H33 M0 40V33 M-40 0H-33" stroke="#a68b70" stroke-width="3"/></g>
    <path d="M0 425 Q200 372 430 426 T1000 415V600H0Z" fill="#bd8f70"/>
    <path d="M0 493H1000M0 553H1000" stroke="#dfb798" stroke-width="7" opacity=".7"/>
    <g transform="translate(184 367)"><ellipse cy="24" rx="63" ry="16" fill="#6e5346" opacity=".2"/><path d="M-43-15H38L30 45Q0 57-31 45Z" fill="#fff3df" stroke="#ab7f66" stroke-width="5"/><path d="${right ? "M-38-1 Q-76-8 -71 20 Q-68 39 -34 31" : "M38-1 Q76-8 71 20 Q68 39 34 31"}" fill="none" stroke="#ab7f66" stroke-width="7"/><ellipse cy="-15" rx="41" ry="11" fill="#a96c4b"/><path d="M-24-17Q0-8 22-17" stroke="#f6ddbc" stroke-width="4"/><path d="M-13 9H15" stroke="#d6b49b" stroke-width="3"/></g>
    <g transform="translate(585 395)"><ellipse cy="14" rx="58" ry="13" fill="#e6c6a9"/><circle cx="-24" cy="-4" r="23" fill="#e2ad63"/><circle cx="23" cy="-4" r="23" fill="${right ? "#9b6e4f" : "#e2ad63"}"/><circle cx="-30" cy="-10" r="3" fill="#956d4a"/><circle cx="-17" cy="2" r="3" fill="#956d4a"/><circle cx="24" cy="-9" r="3" fill="#956d4a"/></g>
    <g transform="translate(771 281)"><path d="M0 3V107" stroke="#91775e" stroke-width="8"/><path d="M-34 110H34" stroke="#91775e" stroke-width="8"/><path d="M0 21 Q-34 2 -40 -31 Q-7 -26 0 4 Q3 -39 37 -48 Q39 -14 0 21 M0 52 Q-37 34 -43 4 Q-12 9 0 40 Q7 9 38 3 Q36 35 0 52 M0 78 Q-29 65 -34 43 Q-8 45 0 67 Q5 42 31 39 Q28 66 0 78" fill="#839a79"/>${right ? '<path d="M1 43Q29 19 43 29Q38 49 2 53" fill="#a2b58b"/>' : ""}<circle cx="0" cy="-49" r="11" fill="#d38e72"/></g>
    <g transform="translate(849 475)"><ellipse rx="99" ry="26" fill="#7e5d4c" opacity=".28"/><rect x="-94" y="-19" width="188" height="39" rx="18" fill="#8c684f"/><path d="M-76-15V17M-38-16V18M0-17V18M38-16V17M76-15V17" stroke="${right ? "#f1d6b5" : "#b89474"}" stroke-width="7"/></g>
    <path d="M110 445H352" stroke="#755e4c" stroke-width="13" stroke-linecap="round"/>
    <path d="M147 456V565M314 456V565" stroke="#755e4c" stroke-width="13"/>
    <g fill="#f0d6b4"><circle cx="870" cy="118" r="7"/><circle cx="900" cy="155" r="5"/><circle cx="126" cy="185" r="6"/></g>
  `, "#ead4c0", "#d6b18e", "#bd9679");
}

function coastScene(right) {
  const gulls = right
    ? '<path d="M450 231q15-20 30 0q15-20 30 0" fill="none" stroke="#627b80" stroke-width="5" stroke-linecap="round"/>'
    : '<path d="M450 231q15-20 30 0q15-20 30 0 M492 205q12-15 24 0q12-15 24 0" fill="none" stroke="#627b80" stroke-width="5" stroke-linecap="round"/>';
  return svgWrap(`
    <circle cx="144" cy="191" r="37" fill="#f1c77f"/><g stroke="#e9b56d" stroke-width="7" stroke-linecap="round">${right ? '<path d="M144 137V122M144 260V245M90 191H75M213 191H198M106 153L94 141M194 241L182 229M182 153L194 141"/>' : '<path d="M144 137V122M144 260V245M90 191H75M213 191H198M106 153L94 141M194 241L182 229M182 153L194 141M106 229L94 241M182 153L194 141"/>'}</g>
    <path d="M0 330 Q130 300 270 332 T550 328 T820 318 T1000 335V600H0Z" fill="#82b8bc"/>
    <path d="M0 382Q120 355 250 382T500 380T760 373T1000 389M0 438Q120 411 250 438T500 436T760 429T1000 445" fill="none" stroke="#d7eff0" stroke-width="13" opacity=".85"/>
    <path d="M0 500Q180 468 370 504T750 494T1000 510V600H0Z" fill="#e8c998"/>
    ${gulls}
    <g transform="translate(293 356)"><path d="M-100 35Q0 54 117 28L84 71H-70Z" fill="#886b57"/><path d="M-10 33V-105L-95 22Z" fill="#fff2d5" stroke="#9b826b" stroke-width="5"/><path d="M-2 23V-129L91 12Z" fill="${right ? "#e39577" : "#c07c62"}" stroke="#9b826b" stroke-width="5"/><path d="M-2-129V32" stroke="#715e51" stroke-width="7"/><path d="M-10 33H95" stroke="#715e51" stroke-width="6"/><path d="M0 68Q30 88 60 69" fill="none" stroke="#d8c29d" stroke-width="5"/></g>
    <g transform="translate(674 420)"><path d="M0-56L36-39V20Q32 61 0 78Q-32 61-36 20V-39Z" fill="${right ? "#d16d58" : "#e6b15f"}" stroke="#806a55" stroke-width="5"/><path d="M-35-36L0-18L35-36M0-18V74" fill="none" stroke="#f5e2bd" stroke-width="5"/><path d="M-14-55V-69H15V-55" fill="#8c785f" stroke="#806a55" stroke-width="4"/><path d="M-23 23H21" stroke="#f8e8cb" stroke-width="4"/></g>
    <g transform="translate(796 472)"><path d="M-42 17Q-44-31-12-36Q6-68 31-37Q59-19 36 18Q8 48-25 34Z" fill="#e7ae77" stroke="#a77c5e" stroke-width="5"/><path d="${right ? "M-22 16Q-15-5-7-25M0 25Q9 0 17-28" : "M-22 16Q-15-5-7-25M0 25Q9 0 17-28M20 17Q33-3 38-20"}" fill="none" stroke="#f5d6a5" stroke-width="5"/></g>
    <path d="M0 557Q160 537 320 560T650 557T1000 552" fill="none" stroke="#d1ad7f" stroke-width="7" opacity=".7"/>
    <g fill="#fff2db"><circle cx="548" cy="518" r="5"/><circle cx="919" cy="501" r="4"/><circle cx="102" cy="531" r="4"/></g>
  `, "#cce5e5", "#e3c598", "#c3dfda");
}

function studioScene(right) {
  return svgWrap(`
    <rect x="48" y="42" width="904" height="363" rx="8" fill="#eee5d9" stroke="#a9957f" stroke-width="8"/>
    <path d="M500 45V404M53 230H947" stroke="#b09b85" stroke-width="7"/>
    <path d="M0 425H1000V600H0Z" fill="#a98c77"/>
    <path d="M0 490H1000M0 558H1000" stroke="#c9aa8d" stroke-width="6" opacity=".6"/>
    <g transform="translate(196 297)"><rect x="-63" y="-95" width="126" height="190" rx="7" fill="#8d715e"/><path d="M-57-25H57M-57 38H57" stroke="#f1dfbf" stroke-width="8"/><rect x="-45" y="-77" width="23" height="50" rx="3" fill="#d47e6c"/><rect x="-12" y="-69" width="22" height="42" rx="3" fill="${right ? "#e6c27c" : "#839879"}"/><rect x="21" y="-84" width="24" height="57" rx="3" fill="#8f9db0"/><rect x="-40" y="-7" width="25" height="44" rx="3" fill="#d4ab78"/><rect x="-5" y="-4" width="26" height="41" rx="3" fill="#a77d91"/><rect x="28" y="-13" width="21" height="50" rx="3" fill="#84977b"/><rect x="-43" y="49" width="30" height="39" rx="3" fill="#759094"/><rect x="-4" y="47" width="26" height="41" rx="3" fill="#d99d72"/></g>
    <g transform="translate(455 206)"><circle r="50" fill="#f5e6c7" stroke="#8f7461" stroke-width="7"/><circle r="4" fill="#836d5d"/><path d="M0 0V-28M0 0L${right ? "25" : "33"} 18" stroke="#806a5b" stroke-width="5" stroke-linecap="round"/><path d="M0-38V-32M38 0H32M0 38V32M-38 0H-32" stroke="#a18b74" stroke-width="3"/></g>
    <g transform="translate(665 365)"><path d="M-43 0Q-39 64-27 74H28Q40 63 44 0Z" fill="#87949b" stroke="#657578" stroke-width="5"/><path d="M0 2V-46M-13-28Q-39-45-36-68Q-10-66 0-47M12-24Q37-47 42-67Q15-67 0-43" fill="none" stroke="#607e63" stroke-width="6"/><g fill="#e5a181"><circle cx="0" cy="-55" r="15"/><circle cx="-17" cy="-66" r="11"/><circle cx="17" cy="-66" r="11"/>${right ? "" : '<circle cx="0" cy="-77" r="10"/>'}</g><circle cy="-57" r="6" fill="#e8c970"/></g>
    <g transform="translate(781 429)"><ellipse cy="73" rx="77" ry="13" fill="#725b4f" opacity=".3"/><path d="M-56 12Q-61-32-37-48Q-18-64 0-45Q19-65 39-48Q63-30 55 12L37 39H-39Z" fill="#837466"/><path d="M-37-44L-49-75L-14-58M22-58L51-77L43-41" fill="#837466" stroke="#6a5b50" stroke-width="5"/><ellipse cx="-19" cy="-6" rx="4" ry="6" fill="#eadbaf"/><ellipse cx="20" cy="-6" rx="4" ry="6" fill="#eadbaf"/><path d="M-5 5L0 10L5 5M0 10Q-9 22-17 13M0 10Q9 22 17 13" fill="none" stroke="#544b44" stroke-width="3"/><path d="${right ? "M52 24Q89 14 95-18Q101-45 82-49" : "M52 24Q82 51 98 29Q113 9 96-3"}" fill="none" stroke="#6a5b50" stroke-width="9" stroke-linecap="round"/></g>
    <g transform="translate(885 254)"><rect x="-50" y="-61" width="100" height="118" rx="4" fill="#bb9276" stroke="#765d50" stroke-width="7"/><rect x="-39" y="-50" width="78" height="96" fill="#e6d5bd"/><circle cx="-7" cy="-5" r="24" fill="#e6af79"/><path d="M-25 22Q-3 1 19 24" fill="none" stroke="#8fa083" stroke-width="8"/><path d="${right ? "M-14-35L-2-13 21-12 3 2 8 25-13 13-34 25-29 2-47-12-24-13Z" : "M-14-35L-2-13 21-12 3 2 8 25-13 13-34 25-29 2-47-12-24-13Z"}" fill="${right ? "#fff0ce" : "#8397a1"}" transform="translate(25 -29) scale(.38)"/></g>
    <path d="M97 427H404" stroke="#765f4f" stroke-width="13" stroke-linecap="round"/><path d="M133 437V565M370 437V565" stroke="#765f4f" stroke-width="12"/>
    <g transform="translate(528 427)"><path d="M-38 0H38L29 69H-29Z" fill="#d4b28c"/><path d="M-22 0V-28Q-22-49 0-49Q22-49 22-28V0" fill="none" stroke="#8b755d" stroke-width="8"/><path d="M-10 19H10M-9 36H11" stroke="#f3dfc5" stroke-width="4"/></g>
  `, "#ded6e6", "#c9b9a8", "#c8bbc9");
}

function marketScene(right) {
  return svgWrap(`
    <path d="M0 0H1000V355Q780 314 562 354T0 340Z" fill="#425251" opacity=".38"/>
    <path d="M0 411Q180 361 360 416T730 405T1000 417V600H0Z" fill="#a47760"/>
    <path d="M0 492H1000M0 559H1000" stroke="#c49775" stroke-width="8" opacity=".55"/>
    <path d="M52 83Q288 161 485 70T930 78" fill="none" stroke="#695e4c" stroke-width="7"/>
    <g transform="translate(182 219)"><path d="M-36-34Q-35-61 0-65Q35-61 36-34L27 25Q0 44-27 25Z" fill="${right ? "#e9c879" : "#d88366"}" stroke="#755b47" stroke-width="5"/><path d="M-36-34H36M-25 27H25" stroke="#f0d99b" stroke-width="5"/><path d="M0-61V-77" stroke="#6e604a" stroke-width="5"/><path d="M-8-7Q0-20 8-7Q0 7-8-7Z" fill="#fff0bd"/></g>
    <g transform="translate(429 211)"><path d="M-82-36H82V48H-82Z" fill="#d8b27b" stroke="#745c48" stroke-width="7"/><path d="M-91-40L-67-61H68L91-40" fill="#806b56"/><text x="0" y="18" text-anchor="middle" font-family="Georgia,serif" font-size="46" font-weight="bold" fill="#675843">${right ? "茶" : "花"}</text></g>
    <path d="M83 338H918L985 414H19Z" fill="#cb9c6c" stroke="#775c48" stroke-width="6"/>
    <path d="M108 349H892L927 394H72Z" fill="#e1bb8f"/>
    <path d="M91 414V578M907 414V578" stroke="#775d49" stroke-width="17"/>
    <g transform="translate(622 407)"><path d="M-68 13Q-52-43-1-42Q44-55 67 11L54 43H-53Z" fill="#96785d" stroke="#715741" stroke-width="5"/><circle cx="-28" cy="-8" r="19" fill="${right ? "#dc795d" : "#e6bf69"}"/><circle cx="13" cy="-10" r="20" fill="#d77559"/><circle cx="46" cy="-3" r="18" fill="#e8c36e"/><path d="M-31-26Q-26-41-14-39M9-28Q12-43 25-39M43-20Q49-36 60-33" fill="none" stroke="#71825e" stroke-width="5"/><path d="M-43 13H49" stroke="#cfac78" stroke-width="4"/></g>
    <g transform="translate(828 168)"><circle r="49" fill="#efd393"/><circle cx="20" cy="-14" r="43" fill="${right ? "#e9c879" : "#425251"}"/><circle cx="-63" cy="-60" r="3" fill="#fff0c8"/><circle cx="63" cy="-77" r="4" fill="#fff0c8"/></g>
    ${right ? '<g transform="translate(822 435)"><path d="M-34 15Q-38-18-20-26Q-7-36 3-23Q17-37 29-24Q43-8 33 16L22 30H-24Z" fill="#5e6256"/><path d="M-19-24L-25-47L-5-33M15-31L32-47L27-23" fill="#5e6256"/><circle cx="-12" cy="-7" r="3" fill="#f4e3b2"/><circle cx="13" cy="-7" r="3" fill="#f4e3b2"/><path d="M33 8Q53 17 56 2" fill="none" stroke="#5e6256" stroke-width="7" stroke-linecap="round"/></g>' : ""}
    <g fill="#f0d59a" opacity=".8"><circle cx="96" cy="155" r="4"/><circle cx="721" cy="128" r="3"/><circle cx="935" cy="253" r="4"/><circle cx="344" cy="91" r="3"/></g>
    <path d="M0 583Q190 565 370 585T730 581T1000 586" fill="none" stroke="#785c48" stroke-width="6" opacity=".5"/>
  `, "#d5b68f", "#b98c6c", "#97765e");
}

function sceneSvg(levelIndex, right) {
  const type = LEVELS[levelIndex].type;
  if (type === "garden") return gardenScene(right);
  if (type === "cafe") return cafeScene(right);
  if (type === "coast") return coastScene(right);
  if (type === "studio") return studioScene(right);
  return marketScene(right);
}

function imageUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function renderLevelPicker() {
  elements.levelPicker.replaceChildren();
  LEVELS.forEach((level, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "level-button";
    button.setAttribute("aria-current", index === state.level ? "true" : "false");
    const best = Number(state.bestByLevel[index]) || 0;
    button.innerHTML = `<span class="level-number">${String(index + 1).padStart(2, "0")}</span><span class="level-name">${level.title}</span>${best ? '<span class="level-check" aria-label="Completed">✓</span>' : ""}`;
    button.addEventListener("click", () => startLevel(index));
    elements.levelPicker.append(button);
  });
}

function setLevelImages() {
  const level = LEVELS[state.level];
  elements.leftImage.src = imageUrl(sceneSvg(state.level, false));
  elements.rightImage.src = imageUrl(sceneSvg(state.level, true));
  elements.leftImage.alt = `Scene A for ${level.title}`;
  elements.rightImage.alt = `Scene B for ${level.title}`;
}

function startLevel(index) {
  if (index < 0 || index >= LEVELS.length) return;
  clearInterval(state.tickHandle);
  state.level = index;
  state.found = new Set();
  state.score = 0;
  state.seconds = LEVELS[index].time;
  state.hints = HINTS_PER_ROUND;
  state.running = true;
  state.paused = false;
  state.finished = false;
  state.hintIndex = -1;
  elements.pauseVeil.hidden = true;
  elements.resultVeil.hidden = true;
  setLevelImages();
  renderLevelPicker();
  render();
  state.tickHandle = setInterval(tick, 1000);
}

function tick() {
  if (!state.running || state.paused || state.finished) return;
  state.seconds = Math.max(0, state.seconds - 1);
  renderTimer();
  if (state.seconds === 0) finishLevel(false);
}

function renderTimer() {
  const minutes = Math.floor(state.seconds / 60);
  const seconds = state.seconds % 60;
  elements.timer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  elements.timer.classList.toggle("timer-warning", state.seconds <= 30);
  elements.timerPill.classList.toggle("timer-warning", state.seconds <= 30);
}

function renderMarkers() {
  elements.leftMarkers.replaceChildren();
  elements.rightMarkers.replaceChildren();
  state.found.forEach((index) => {
    const { x, y } = LEVELS[state.level].differences[index];
    for (const container of [elements.leftMarkers, elements.rightMarkers]) {
      const marker = document.createElement("span");
      marker.className = "marker";
      marker.style.setProperty("--x", `${x / 10}%`);
      marker.style.setProperty("--y", `${y / 6}%`);
      container.append(marker);
    }
  });
}

function render() {
  const total = LEVELS[state.level].differences.length;
  elements.kicker.textContent = `LEVEL ${String(state.level + 1).padStart(2, "0")}`;
  elements.title.textContent = LEVELS[state.level].title;
  elements.found.textContent = state.found.size;
  elements.remaining.textContent = total - state.found.size;
  elements.score.textContent = String(state.score).padStart(4, "0");
  elements.best.textContent = String(state.highScore).padStart(4, "0");
  elements.progress.style.width = `${(state.found.size / total) * 100}%`;
  elements.hintCount.textContent = state.hints;
  elements.hintButton.disabled = state.hints <= 0 || state.paused || state.finished || !state.running;
  elements.pauseButton.disabled = state.finished || !state.running;
  elements.pauseButton.innerHTML = state.paused ? '<span aria-hidden="true">▶</span> Resume' : '<span aria-hidden="true">Ⅱ</span> Pause';
  renderTimer();
  renderMarkers();
}

function findDifference(event) {
  if (!state.running || state.paused || state.finished) return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 1000;
  const y = ((event.clientY - rect.top) / rect.height) * 600;
  const differences = LEVELS[state.level].differences;
  let match = -1;
  let nearest = Infinity;
  differences.forEach((point, index) => {
    const distance = Math.hypot(point.x - x, (point.y - y) * (1000 / 600));
    if (distance < nearest) {
      nearest = distance;
      match = index;
    }
  });
  if (match >= 0 && nearest <= 48 && state.found.has(match)) {
    showToast("You already spotted that one.");
  } else if (match >= 0 && nearest <= 48) {
    state.found.add(match);
    state.score += POINTS_PER_FIND;
    if (state.score > state.highScore) state.highScore = state.score;
    saveProgress();
    render();
    playTone(680, 0.12, "sine");
    const image = event.currentTarget.parentElement.querySelector("img");
    image.classList.add("correct-flash");
    window.setTimeout(() => image.classList.remove("correct-flash"), 450);
    if (state.found.size === differences.length) finishLevel(true);
  } else {
    state.score = Math.max(0, state.score - 10);
    render();
    playTone(180, 0.12, "triangle");
    showToast("Not quite — take another look.");
  }
}

function showHint() {
  if (!state.running || state.paused || state.finished || state.hints <= 0) return;
  const next = LEVELS[state.level].differences.findIndex((_, index) => !state.found.has(index));
  if (next < 0) return;
  state.hints -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintIndex = next;
  render();
  showHintMarker(next);
  playTone(430, 0.13, "sine");
  window.setTimeout(() => {
    state.hintIndex = -1;
    document.querySelectorAll(".hint-marker").forEach((marker) => marker.remove());
  }, 2400);
}

function showHintMarker(index) {
  const { x, y } = LEVELS[state.level].differences[index];
  for (const container of [elements.leftMarkers, elements.rightMarkers]) {
    const marker = document.createElement("span");
    marker.className = "hint-marker";
    marker.style.setProperty("--x", `${x / 10}%`);
    marker.style.setProperty("--y", `${y / 6}%`);
    container.append(marker);
  }
}

function togglePause() {
  if (!state.running || state.finished) return;
  state.paused = !state.paused;
  elements.pauseVeil.hidden = !state.paused;
  render();
}

function finishLevel(won) {
  if (state.finished) return;
  state.finished = true;
  state.running = false;
  state.paused = false;
  clearInterval(state.tickHandle);
  elements.pauseVeil.hidden = true;
  const bonus = won ? state.seconds * 2 + state.hints * 25 : 0;
  if (won) {
    state.score += bonus;
    state.highScore = Math.max(state.highScore, state.score);
    state.bestByLevel[state.level] = Math.max(Number(state.bestByLevel[state.level]) || 0, state.score);
    playTone(790, 0.18, "sine");
    window.setTimeout(() => playTone(990, 0.22, "sine"), 150);
  }
  saveProgress();
  render();
  const isLast = state.level === LEVELS.length - 1;
  $("#result-sparkle").textContent = won ? "✳" : "◷";
  $("#result-eyebrow").textContent = won ? "A LOVELY EYE FOR DETAIL" : "TIME FOR A BREATHER";
  $("#result-title").textContent = won ? (isLast ? "Every scene, beautifully spotted!" : "Beautifully spotted!") : "Time is up!";
  $("#result-copy").textContent = won
    ? `You found all ${LEVELS[state.level].differences.length} little differences${bonus ? ` and earned a ${bonus}-point bonus` : ""}.`
    : `You found ${state.found.size} of ${LEVELS[state.level].differences.length} differences. Give it another try.`;
  $("#round-score").textContent = won ? `+${state.score} points` : `${state.score} points`;
  $("#next-level").innerHTML = isLast ? 'Play the first scene again <span aria-hidden="true">↻</span>' : 'Next little scene <span aria-hidden="true">→</span>';
  $("#next-level").onclick = () => startLevel(isLast ? 0 : state.level + 1);
  elements.resultVeil.hidden = false;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  clearTimeout(state.toastTimeout);
  state.toastTimeout = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 1800);
}

function playTone(frequency, duration, waveform) {
  if (state.muted) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
    oscillator.onended = () => context.close();
  } catch (error) {
    console.warn("Could not play the game sound.", error);
  }
}

function toggleSound() {
  state.muted = !state.muted;
  $("#sound-icon").textContent = state.muted ? "♪̸" : "♪";
  $("#sound-toggle").setAttribute("aria-label", state.muted ? "Unmute sounds" : "Mute sounds");
  $("#sound-toggle").title = state.muted ? "Unmute sounds" : "Mute sounds";
  saveProgress();
}

function initialize() {
  loadSave();
  $("#sound-icon").textContent = state.muted ? "♪̸" : "♪";
  $("#sound-toggle").setAttribute("aria-label", state.muted ? "Unmute sounds" : "Mute sounds");
  $("#sound-toggle").title = state.muted ? "Unmute sounds" : "Mute sounds";
  renderLevelPicker();
  for (const button of document.querySelectorAll(".image-hitarea")) {
    button.addEventListener("click", findDifference);
  }
  elements.hintButton.addEventListener("click", showHint);
  elements.pauseButton.addEventListener("click", togglePause);
  $("#resume-overlay").addEventListener("click", togglePause);
  $("#restart-button").addEventListener("click", () => startLevel(state.level));
  $("#retry-level").addEventListener("click", () => startLevel(state.level));
  $("#sound-toggle").addEventListener("click", toggleSound);
  startLevel(0);
}

initialize();
