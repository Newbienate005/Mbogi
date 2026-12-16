/* Mbogi game icons: one colour and one line icon per game, shared by every page.
   mbogiIcon('meme', 40) -> a coloured rounded badge with the white icon inside. */
(function (root) {
  const S = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICONS = {
    // Most Likely To: point at the friend it fits
    likely: { c: '#e0156b', svg: S('<circle cx="8" cy="7" r="3"/><path d="M2.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6"/><path d="M14 10h7"/><path d="m18.5 7.5 2.5 2.5-2.5 2.5"/>') },
    // Would You Rather: a fork in the road
    wyr: { c: '#1e88e5', svg: S('<path d="M12 21v-8"/><path d="M12 13 6 6"/><path d="m12 13 6-7"/><path d="M6 6h3.5M6 6v3.5"/><path d="M18 6h-3.5M18 6v3.5"/>') },
    // Never Have I Ever: hand up
    nhie: { c: '#2e9d4f', svg: S('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 11V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-.8a5 5 0 0 1-4.3-2.4L4.3 14.9a1.5 1.5 0 0 1 2.5-1.7L8 15"/>') },
    // Hot Takes: flame
    takes: { c: '#f4511e', svg: S('<path d="M12 3c.8 3.2 4.5 4.8 4.5 9.5a4.5 4.5 0 0 1-9 0c0-1.8.7-3.1 1.8-4.1.1 1.7.9 2.7 2 2.9-.6-2.8-.2-5.6.7-8.3z"/>') },
    // Rate It: star
    rate: { c: '#8e24aa', svg: S('<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>') },
    // Cap It!: a meme picture with its caption
    meme: { c: '#15120a', svg: S('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15h18"/><circle cx="8.5" cy="7.5" r="1.5"/><path d="m3 13 5-3.5 3 2.2 3.5-2.7L21 13"/><path d="M7.5 18h9"/>') },
    // Kenya Trivia Rush: lightning
    trivia: { c: '#00897b', svg: S('<path d="M13.5 2.5 4.5 14h7l-1 7.5 9-11.5h-7z"/>') },
    // Holier than Thou: open Bible with a halo
    bible: { c: '#a1660a', svg: S('<ellipse cx="12" cy="3.6" rx="4" ry="1.3"/><path d="M3 8.5c3-1.3 6-1.2 9 .6 3-1.8 6-1.9 9-.6V20c-3-1.3-6-1.2-9 .6-3-1.8-6-1.9-9-.6z"/><path d="M12 9.1v11.5"/>') },
    // Who Said That?: speech bubble with a question mark
    wst: { c: '#ef6c00', svg: S('<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M9.6 9a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.4v.4"/><circle cx="12" cy="15" r=".5"/>') },
    // Mbogi Mole: spy mask
    mole: { c: '#546e7a', svg: S('<path d="M3 10.5C3 9 4.3 8 6 8h12c1.7 0 3 1 3 2.5v.5c0 3-2 5-4.5 5-1.6 0-2.7-1.3-4.5-1.3S9.1 16 7.5 16C5 16 3 14 3 11z"/><circle cx="8.5" cy="11.5" r="1.3"/><circle cx="15.5" cy="11.5" r="1.3"/>') },
    // Truth or Dare: spin the bottle
    tod: { c: '#c62828', svg: S('<g transform="rotate(38 12 12)"><path d="M10 3h4"/><path d="M10.5 3v4L8.5 9.5V20a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1V9.5L13.5 7V3"/><path d="M8.5 14h7"/></g>') },
    // Charades: phone on the forehead, tilt up or down
    charades: { c: '#3949ab', svg: S('<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M11 18h2"/><path d="M4 9a8 8 0 0 0 0 6"/><path d="M20 9a8 8 0 0 1 0 6"/>') },
    // Pass the Bomb
    bomb: { c: '#4e342e', svg: S('<circle cx="10.5" cy="14.5" r="6.5"/><path d="m13.6 9.2 2.7 2.7"/><path d="m14.9 10.5 1.6-1.6"/><path d="M16.5 8.9c.4-1.8 1.9-2.6 3.4-2"/><path d="M21.5 2.8v1.4M23 4.8h-1.4M20 3.3l.8.8"/><path d="M7.4 13.2a3.4 3.4 0 0 1 2-2.1"/>') },
    // One-phone version: pass the phone around the circle
    local: { c: '#e0156b', svg: S('<rect x="9" y="7" width="6" height="11" rx="1.5"/><path d="M4 12a8 8 0 0 1 13.5-5.8"/><path d="m17.5 3.5 0 2.7-2.7 0"/><path d="M20 12a8 8 0 0 1-13.5 5.8"/><path d="m6.5 20.5 0-2.7 2.7 0"/>') }
  };
  function mbogiIcon(key, size) {
    const i = ICONS[key]; if (!i) return '';
    const s = Number(size) || 36;
    return '<span class="mi" style="width:' + s + 'px;height:' + s + 'px;background:' + i.c + ';border-radius:' + Math.round(s * 0.3) + 'px">' + i.svg + '</span>';
  }
  root.MBOGI_ICONS = ICONS; root.mbogiIcon = mbogiIcon;
  if (typeof module !== 'undefined') module.exports = { ICONS, mbogiIcon };
})(typeof window !== 'undefined' ? window : globalThis);
