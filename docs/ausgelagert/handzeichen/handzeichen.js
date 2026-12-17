/* Eigene Solmisations-Handzeichen (Kodály/Curwen-Stil, selbst gezeichnet, Umriss-Stil).
   Aus Musikwerkzeug app-v177, Üben › Vom Blatt singen. Siehe README.md. */
const SG_HAND = {
  // do: closed fist, knuckles toward the viewer, thumb across
  do: '<path class="a" d="M42 70 L40 100 H62 L60 70Z"/><rect x="25" y="26" width="50" height="48" rx="15"/><path class="l" d="M38 31v20M50 30v21M62 31v20"/><rect x="29" y="52" width="38" height="14" rx="7"/>',
  // re: flat hand, palm down, fingers slanting up
  re: '<path class="a" d="M60 64 L82 100 H100 V88 L76 56Z"/><g transform="rotate(-32 62 60)"><path d="M15 50 Q11 50 11 55 V65 Q11 70 16 70 H68 Q78 70 78 60 Q78 50 68 50Z"/><path class="l" d="M14 55.5H46M14 60H46M14 64.5H44"/><rect x="44" y="65" width="20" height="10" rx="5"/></g>',
  // mi: flat hand, palm down, level
  mi: '<path class="a" d="M62 52 L84 100 H100 V84 L78 46Z"/><path d="M13 40 Q9 40 9 45 V55 Q9 60 14 60 H70 Q80 60 80 50 Q80 40 70 40Z"/><path class="l" d="M12 45.5H44M12 50H44M12 54.5H42"/><rect x="42" y="55" width="22" height="10" rx="5"/>',
  // fa: fist, thumb pointing down
  fa: '<path class="a" d="M60 40 L88 70 L98 58 L70 30Z"/><rect x="24" y="22" width="46" height="40" rx="13"/><path class="l" d="M36 27v18M47 26v19M58 27v18"/><rect x="30" y="52" width="13" height="38" rx="6.5"/>',
  // so: flat hand upright, palm toward the singer, fingers sideways
  so: '<path class="a" d="M64 44 L86 100 H100 V80 L78 38Z"/><path d="M14 30 H66 Q78 30 78 42 V60 Q78 72 66 72 H14 Q8 72 8 66 V36 Q8 30 14 30Z"/><path class="l" d="M10 41H46M10 51H46M10 61H46"/><rect x="50" y="18" width="11" height="24" rx="5.5"/>',
  // la: hand hanging loosely from the wrist, fingers down
  la: '<path class="a" d="M60 40 L84 100 H100 V80 L74 30Z"/><path class="o" d="M70 36 L42 38 Q32 39 31 50 L30 76"/><path class="i" d="M70 36 L42 38 Q32 39 31 50 L30 76"/><path class="l" d="M27 54 L26.5 80M34 54 L33.5 80"/>',
  // ti: fist, index finger pointing up at a slant
  ti: '<path class="a" d="M48 74 L52 100 H72 L66 70Z"/><rect x="32" y="40" width="44" height="40" rx="13"/><path class="l" d="M46 58v18M57 56v20M67 58v18"/><g transform="rotate(-38 40 46)"><rect x="34" y="6" width="12" height="44" rx="6"/></g>',
};
const sgHand = (syl, cls) => `<svg class="sg-hand${cls ? ' ' + cls : ''}" viewBox="0 0 100 100" aria-hidden="true">${SG_HAND[syl.replace(/[,']/g, '')]}</svg>`;
