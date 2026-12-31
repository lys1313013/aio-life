/* 从首页抬头 11–20 号稿提取的矢量图层，供独立导出。 */
(function(root){
  const layers={
    "flock": `<g id="flock" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.45">
  <path d="M0 9q5-1 8 3 2-5 7-6m7-4q4-1 6 2 1-3 5-4m-8 15q2.8-.5 4.5 2 1-3 4-3.5" />
</g>`,
    "swift": `<path id="swift" d="M0 5Q5 4 9 7 12 1 20 0q-8 3-10 10Q6 6 0 5" fill="currentColor" />`,
    "fir": `<g id="fir" fill="currentColor">
  <path d="M0 0-6 16l3.6-1.3L-10 29l5.5-1.5L-14 44l12.8-1V49h2.4v-6L14 44 4.5 27.5 10 29 2.4 14.7 6 16Z" />
</g>`,
    "poplar": `<path id="poplar" d="M0 0C-2 1-6 16-5 24q0 7 4.3 7v5H1v-5q5-.8 4.2-9.2C5 15 2 1 0 0" fill="currentColor" />`,
    "puff": `<path id="puff" fill="currentColor" d="M0 13q2-5 11-4 3-6 11-4C30-4 44 0 46 8q12-2 17 5Z" />`,
    "spark": `<path id="spark" fill="currentColor" d="M0-5Q.45-.45 3.8 0 .45.45 0 5-.45.45-3.8 0-.45-.45 0-5" />`,
    "stardust": `<g id="stardust" fill="#fff8e6">
  <circle cx="37" cy="40" r=".7" /><circle cx="105" cy="26" r=".55" /><circle cx="73" cy="35" r=".7" />
  <circle cx="164" cy="34" r=".8" /><circle cx="190" cy="50" r=".9" /><circle cx="204" cy="10" r=".6" />
  <circle cx="213" cy="34" r="1.1" /><circle cx="235" cy="18" r=".75" /><circle cx="249" cy="48" r=".6" />
  <circle cx="260" cy="8" r="1" /><circle cx="284" cy="23" r=".7" /><circle cx="305" cy="34" r=".75" />
  <circle cx="323" cy="8" r=".9" /><circle cx="330" cy="46" r=".7" /><circle cx="354" cy="19" r=".85" />
  <circle cx="370" cy="6" r=".7" /><circle cx="388" cy="30" r=".9" /><circle cx="397" cy="11" r="1" />
  <use href="#spark" transform="translate(257 32) scale(.8)" color="#fff" />
  <use href="#spark" transform="translate(341 14) scale(.6)" color="#fff" />
</g>`,
    "mist-fade": `<linearGradient id="mist-fade" x2="0" y2="1"><stop stop-color="#89b6a0" /><stop offset="1" stop-color="#dfe6bc" /></linearGradient>`,
    "tea-hills": `<g id="tea-hills">
  <circle cx="291" cy="39" r="36" fill="#fff2bc" opacity=".45" />
  <circle cx="291" cy="39" r="23" fill="#ffbd77" />
  <path d="M95 104Q191 89 229 44Q240 35 253 42L268 50Q282 56 303 46T338 44L377 27Q392 20 400 24V104" fill="#dddba9" />
  <path d="M9 104C70 84 138 111 186 75Q204 57 213 56Q222 55 250 65T307 55C352 25 365 67 400 43V104" fill="url(#mist-fade)" />
  <g fill="#ffffe8" opacity=".63"><path d="M201 73q37-10 70-6t59 0q-47 11-129 6M252 55q22-5 74-2l-56 3Z" />
    <path d="M186 83q18-8 59-2-35 4-59 2" /></g>
  <use href="#flock" transform="translate(191 20) scale(.9)" color="#477562" />
  <g color="#4b8367"><use href="#poplar" transform="translate(350 32) scale(.82)" /><use href="#poplar" transform="translate(360 26) scale(1.04)" /><use href="#poplar" transform="translate(370 38) scale(.68)" /></g>
  <g transform="translate(300 46)">
    <path d="M0 10 10 1h28v19H0" fill="#fffbdb" />
    <path d="M18 10H39V20H18" fill="#ebd6a4" />
    <path d="M-3 11 8 0h24l10 11H17L8 3l-8 8" fill="#c46642" />
    <path d="M6 13h5v7H6zm16-1h4v5h-4zm8 0h4v5h-4z" fill="#66533b" />
  </g>
  <path d="M125 104Q177 94 228 78T311 63Q351 61 400 48V104" fill="#9bb95b" />
  <path d="M194 104Q245 83 312 83T400 68V104" fill="#e2cd77" />
  <path d="M163 104Q225 77 310 67L326 68Q249 79 183 104Z" fill="#538d57" />
  <path d="M200 104C259 73 346 77 400 50V62C350 81 282 78 220 104Z" fill="#347b58" />
  <path d="M239 104C292 85 355 87 400 68V81Q361 94 300 96L273 104Z" fill="#2d7056" />
  <path d="M298 104Q373 95 400 86V104" fill="#205d49" />
  <g fill="#f6e7a0"><circle cx="345" cy="95" r="1.6" /><circle cx="352" cy="92" r="1.3" /><circle cx="338" cy="92" r="1.2" /><circle cx="378" cy="86" r="1.4" /></g>
</g>`,
    "sea-glass": `<linearGradient id="sea-glass" x2=".2" y2="1"><stop stop-color="#9ae1e0" /><stop offset="1" stop-color="#3a9cba" /></linearGradient>`,
    "sea-beacon": `<g id="sea-beacon">
  <use href="#puff" transform="translate(185 29) scale(.76)" color="#fff" opacity=".85" />
  <use href="#puff" transform="translate(267 6) scale(1.27)" color="#fffcf1" opacity=".95" />
  <path d="M186 87Q204 62 221 66T259 61Q268 56 287 64T328 70L400 47V84Z" fill="#99c6c9" />
  <path d="M12 104C73 100 177 109 194 80Q226 70 270 72T400 69V104Z" fill="url(#sea-glass)" />
  <path d="M67 104Q167 103 197 84T291 75Q209 74 193 83T67 104" fill="#c3ece6" />
  <path d="M117 104C170 101 210 103 261 87Q290 79 319 89C263 85 249 103 211 104Z" fill="#78d6d4" />
  <g fill="none" stroke="#f7ffff" stroke-linecap="round">
    <path d="M190 83h16m-26 9h35m-46 5h14m65-19h19m5 18h8m-7-15h15m-76 17h17m74-24h12" opacity=".9" />
    <path d="M224 90h20m-7 3h14m28-6h13m-29 13h8" stroke-width="2" />
  </g>
  <g transform="translate(229 56)"><path d="M0 25 13 0V25M15 8l9 17h-9" fill="#fffef3" /><path d="M-2 27H27L22 31H3Z" fill="#456c87" /></g>
  <use href="#swift" transform="translate(237 23) scale(.9)" color="#325c74" />
  <use href="#swift" transform="translate(260 18) scale(.57)" color="#325c74" />
  <use href="#swift" transform="translate(269 36) scale(.6)" color="#325c74" />
  <g transform="translate(341 12)">
    <path d="M-7 20H7L12 64H-12Z" fill="#fff8e9" />
    <path d="M1 20H7L12 64H2Z" fill="#daebdf" />
    <path d="M-8 29H8L9 39H-9ZM-10 48H10L11 58H-11Z" fill="#ed664c" />
    <path d="M-6 8H6V19H-6Z" fill="#315671" /><path d="M-4 10h8v6h-8Z" fill="#ffe190" />
    <path d="M-10 9 0 2 10 9Z" fill="#eb5d43" />
    <path d="M0 0v4M-10 19H10m-7 4h1m-2 20h1" stroke="#294e6b" stroke-linecap="round" stroke-width="2.5" />
  </g>
  <path d="M353 69v-7l8-6h19v16Z" fill="#fff7d6" /><path d="m350 63 10-8h14l9 8Z" fill="#cd5941" />
  <path d="M262 104Q304 74 332 72T400 59V104" fill="#4c9676" />
  <path d="M260 104 285 92 307 91 314 83 335 83 356 76 375 77 388 72 400 73V104Z" fill="#395673" />
  <path d="M286 104 311 92 314 84 334 83 322 95 340 97 353 80 370 78 363 98 389 82 400 83V104Z" fill="#28425a" />
  <path d="M272 93q13-8 26-6l9-4-13 8Z" fill="#fff" opacity=".83" />
</g>`,
    "sakura": `<g id="sakura">
  <path d="M0 0C-8-3-5-9 0-6 5-9 8-3 0 0" fill="currentColor" id="petal" />
  <use href="#petal" transform="rotate(72)" /><use href="#petal" transform="rotate(144)" />
  <use href="#petal" transform="rotate(216)" /><use href="#petal" transform="rotate(288)" />
  <circle r="1.55" fill="#c85373" />
</g>`,
    "rail-car": `<g id="rail-car">
  <rect width="48" height="17" rx="2" fill="#d25856" />
  <path d="M1 1Q1-1 3-1h42q2 0 2 2Z" fill="#6c667c" />
  <path d="M0 3h48v9H0Z" fill="#fff2ce" />
  <path d="M3 4h6v7H3zm9 0h6v6h-6zm8 0h8v6h-8zm10 0h6v6h-6zm9 0h6v7h-6Z" fill="#5f607b" />
  <path d="M12 5h6l-6 5m8-5h8l-8 5m10-5h6l-6 5" fill="#9595a5" />
  <path d="M3 13h6m30 0h6" stroke="#ffcd8a" stroke-width="1.3" />
  <path d="M4 17h6v3H4zm34 0h6v3h-6Z" fill="#463c55" />
</g>`,
    "petal-train": `<g id="petal-train">
  <circle cx="229" cy="44" r="21" fill="#fffbee" />
  <path d="M39 104C165 103 195 104 212 67C243 56 259 33 271 27h9c17 16 38 33 68 35l52 4v38Z" fill="#a8a3c8" />
  <path d="m223 67 51-39 11 28 12-2 36 21Z" fill="#9694ba" />
  <path d="M248 45q13-9 23-18h9l19 16-13-4 2 7-10-9-3 4-4-5-12 11 2-6Z" fill="#fff7f4" />
  <path d="M180 81Q193 74 217 66c41-14 58 6 88-6 35-12 50-9 95-2v28Z" fill="#747997" opacity=".7" />
  <path d="M182 80V68h8v-5h7v10h10V61h11v4h8v12h41V66h13v-6h16v14h28v-5h34v6h42v18H182Z" fill="#6b6a88" />
  <g fill="#f2b8c6"><circle cx="189" cy="85" r="9" /><circle cx="199" cy="79" r="11" /><circle cx="222" cy="78" r="8" /><circle cx="356" cy="74" r="12" /><circle cx="373" cy="74" r="15" /></g>
  <g stroke="#5d5067" fill="none"><path d="M191 85V44m-6 4h15m127 33V39m-7 4h15" stroke-width="1.8" /><path d="M191 48q58 12 136-5 34 10 73 4m-116 16-6-5 6-5 7 5-7 5" stroke-width=".9" /></g>
  <use href="#rail-car" x="208" y="62" /><use href="#rail-car" x="258" y="62" /><use href="#rail-car" x="308" y="62" />
  <path d="M175 104Q184 83 192 83H400V104Z" fill="#bc9aaa" />
  <path d="M186 81H400v6H186zM203 86h11v18h-11zm64 0h11v18h-11zm64 0h11v18h-11z" fill="#57546e" />
  <path d="M105 104Q157 98 178 99q11-13 22-11 22 0 30 16Zm189 0q14-8 27-7 9-9 27-6 10-12 31-9c13-15 32-17 42-16v38Z" fill="#e987a3" />
  <path d="M145 104q20-4 36-4 21-11 38 4Zm195 0q12-8 22-8 17-18 35-9 12-11 27-10v27Z" fill="#bd5a80" />
  <path d="M400 3q-23 22-70 22l-33-6 28 9-44 8q35-1 55-7 20 2 35-4l-9 10-15 8 20-5 16-17 17-3Z" fill="#754254" />
  <g color="#f08ca8">
    <use href="#sakura" transform="translate(397 10) scale(1.8)" /><use href="#sakura" transform="translate(372 14) scale(1.5)" />
    <use href="#sakura" x="340" y="21" /><use href="#sakura" x="365" y="35" /><use href="#sakura" x="312" y="24" />
  </g>
  <g color="#ffb0c0">
    <use href="#sakura" transform="translate(390 23) scale(1.45)" /><use href="#sakura" x="359" y="17" /><use href="#sakura" x="350" y="37" />
    <use href="#sakura" transform="translate(325 28) scale(1.3)" /><use href="#sakura" x="304" y="31" />
    <use href="#sakura" x="373" y="81" /><use href="#sakura" x="191" y="91" />
  </g>
  <g color="#ffe1e5"><use href="#sakura" x="377" y="21" /><use href="#sakura" x="350" y="25" /><use href="#sakura" transform="translate(324 22) scale(.65)" />
    <use href="#sakura" transform="translate(385 80) scale(.9)" /><use href="#sakura" transform="translate(202 90) scale(.7)" /></g>
  <path d="M214 17q6-3 8 0-4 4-8 0m85 28q0-5 6-5-1 6-6 5m-114-7q4-4 7-1-2 3-7 1m76-19q2-5 6-5-1 5-6 5m75 33q2-5 6-5-1 5-6 5" fill="#f490ae" />
</g>`,
    "balloon": `<g id="balloon">
  <path d="M-5 20v6m10-6v6" fill="none" stroke="#876049" stroke-width="1.5" />
  <path d="M-5 25H5L4 32H-4Z" fill="#794e43" />
  <path d="M-5 21C-12 11-21 4-21-6a21 21 0 1 1 42 0C21 4 12 11 5 21Z" fill="currentColor" />
  <path d="M-4 21C-9 11-13 4-13-6q0-21 13-21T13-6c0 10-4 17-9 27Z" fill="#fff4cf" />
  <path d="M-1.2 21Q-5 3-5-6q0-21 5-21T5-6Q5 3 1.2 21Z" fill="currentColor" />
  <path d="M0-27C13-27 21-17 21-6 21 5 12 11 5 21H0Z" fill="#8f5938" opacity=".16" />
  <path d="M-6 20H6" fill="none" stroke="#9d5946" stroke-width="1.5" />
</g>`,
    "sky-meadow": `<g id="sky-meadow">
  <g color="#fffef5" opacity=".95">
    <use href="#puff" transform="translate(167 34) scale(.63)" /><use href="#puff" transform="translate(205 42) scale(1.3)" />
    <use href="#puff" transform="translate(338 25) scale(1.25)" />
    <use href="#puff" transform="translate(320 42) scale(.61)" />
  </g>
  <path d="M102 104C198 104 220 53 265 63S343 73 400 41V104Z" fill="#9ecbbb" />
  <g color="#6fa999">
    <use href="#poplar" transform="translate(230 52) scale(.55)" /><use href="#poplar" transform="translate(238 49) scale(.66)" />
    <use href="#poplar" transform="translate(370 41) scale(.47)" /><use href="#poplar" transform="translate(375 44) scale(.4)" />
  </g>
  <path d="M14 104C116 100 196 109 248 72L400 98v6Z" fill="#bdd86b" />
  <path d="M163 104C234 87 282 69 320 66S358 65 400 54V104Z" fill="#7fbc75" />
  <path d="M263 104Q297 88 332 88L356 85Q338 80 316 79C336 73 364 69 400 66v4Q364 72 341 78C432 93 323 91 301 104Z" fill="#fff3c0" />
  <path d="M39 104C182 105 208 88 290 104ZM327 104Q369 98 400 88V104Z" fill="#439678" />
  <g fill="#ffed8a"><circle cx="209" cy="98" r="2" /><circle cx="149" cy="97" r="1.5" /><circle cx="187" cy="96" r="1.5" /><circle cx="205" cy="94" r="1.5" /><circle cx="393" cy="96" r="1.4" /></g>
  <use href="#balloon" transform="translate(302 36) scale(1)" color="#f4714c" />
  <use href="#balloon" transform="translate(250 26) scale(.5)" color="#f8be47" />
  <use href="#balloon" transform="translate(361 17) scale(.33)" color="#ee8560" />
  <use href="#flock" transform="translate(191 15) scale(.63)" color="#528399" />
</g>`,
    "canopy": `<g id="canopy">
  <path fill="currentColor" d="M0 0C-11 0-12 12-17 20-27 35-15 46 0 45S20 37 17 24Q11-1 0 0" />
  <path fill="#a4442d" opacity=".22" d="M1 0Q18 7 18 30 15 47-7 45 10 37 1 0" />
  <path d="M0 18V57M-9 26 0 35l10-13M0 41l8-6" fill="none" stroke="#81472e" stroke-width="1.8" stroke-linecap="round" />
</g>`,
    "autumn-leaf": `<path id="autumn-leaf" d="M0 0q6 3 10-5Q3-6 0 0" fill="currentColor" />`,
    "amber-trail": `<g id="amber-trail">
  <circle cx="255" cy="44" r="24" fill="#fffbdb" />
  <path d="M120 104C204 103 210 65 243 60T328 48Q359 34 400 44V104Z" fill="#ebbf82" />
  <path d="M67 104C194 102 192 87 232 71Q300 61 400 69V104Z" fill="#e5a053" />
  <g color="#c9823e">
    <use href="#canopy" transform="translate(215 56) scale(.43)" /><use href="#canopy" transform="translate(232 46) scale(.59)" />
    <use href="#canopy" transform="translate(248 60) scale(.3)" />
  </g>
  <path d="M8 104Q175 105 255 74T400 52V104Z" fill="#f2b752" />
  <path d="M70 104Q148 104 197 98T318 104Z" fill="#d77539" />
  <path d="M185 104C212 86 291 87 286 79Q280 74 246 74C313 73 330 79 292 87Q254 95 250 104Z" fill="#fff2bf" />
  <g color="#e98f2a">
    <use href="#canopy" transform="translate(306 39) scale(.68)" /><use href="#canopy" transform="translate(326 28) scale(.98)" />
  </g>
  <use href="#canopy" transform="translate(353 11) scale(1.35)" color="#de5d2c" />
  <use href="#canopy" transform="translate(389 3) scale(1.56)" color="#bc462c" />
  <path d="M258 104Q315 85 353 82T400 70V104" fill="#b4562d" />
  <path d="M327 104Q362 93 400 89V104" fill="#833c28" />
  <g stroke="#87452e" fill="none" stroke-linecap="round">
    <path d="m306 89 94-20m-94 25 94-15" stroke-width="2.6" />
    <path d="M313 85v13m20-18v14m24-20v16m29-24v18" stroke-width="3.9" />
  </g>
  <g color="#df7035"><use href="#autumn-leaf" x="191" y="45" /><use href="#autumn-leaf" transform="translate(278 22) rotate(52)" /><use href="#autumn-leaf" transform="translate(244 20) rotate(-19) scale(.61)" /></g>
  <g color="#f79e3b"><use href="#autumn-leaf" transform="translate(215 29) rotate(53)" /><use href="#autumn-leaf" x="285" y="49" /><use href="#autumn-leaf" x="366" y="37" /></g>
  <g color="#fbd06b"><use href="#autumn-leaf" x="162" y="99" /><use href="#autumn-leaf" x="284" y="101" /><use href="#autumn-leaf" transform="translate(370 89) rotate(40)" /></g>
</g>`,
    "golden-hour": `<linearGradient id="golden-hour" x2="0" y2="1">
  <stop stop-color="#fd9c73" /><stop offset=".64" stop-color="#d97472" /><stop offset="1" stop-color="#a35f77" />
</linearGradient>`,
    "sail-sunset": `<g id="sail-sunset">
  <circle cx="272" cy="53" r="41" fill="#ffdf9a" opacity=".4" />
  <circle cx="272" cy="53" r="30" fill="#fff4c7" />
  <path d="M196 46q49-2 69 0h-69m73-16q19-4 68-3-17 4-68 3" fill="#fff6e1" opacity=".82" />
  <use href="#swift" transform="translate(228 20) scale(.7)" color="#873e50" />
  <use href="#swift" transform="translate(245 13) scale(.43)" color="#873e50" />
  <use href="#swift" transform="translate(213 30) scale(.45)" color="#873e50" />
  <path d="M18 104C110 98 191 118 204 68Q210 55 219 58T256 67H312C337 57 383 43 400 49V104" fill="#e38b79" />
  <path d="M66 104C210 108 208 68 225 68L400 66V104Z" fill="url(#golden-hour)" />
  <path d="M324 66Q350 48 364 50t36-10V67Z" fill="#ba6870" />
  <path d="M246 67h59l-20 3 12 3-36 2-17-2 17-2Zm-1 12 37-3 21 2-30 2 21 3-41 1 18-2Zm4 9 29-2 16 2-36 3Zm9 7 22-2 7 3-36 2Z" fill="#ffd591" />
  <path d="M266 71h16m-24 6h11m-3 6h9m6-2h4m-23 8h9" stroke="#fff8c5" stroke-width="1.5" stroke-linecap="round" />
  <path d="M341 35V79h-26Q334 64 341 35" fill="#fff4d8" />
  <path d="M344 46q12 10 16 31l-16 1Z" fill="#ffc597" />
  <path d="M342 34v49m-7-41-20 37" stroke="#6c3c54" stroke-width="1.4" />
  <path d="M342 34l-10 4 10 2Z" fill="#a5404c" />
  <path d="M308 81h56l-7 6h-40Z" fill="#603453" />
  <path d="M316 90h38l-16 2 11 2-25 1 11-2Z" fill="#91506a" />
  <path d="M82 104C185 105 225 91 255 104Z" fill="#a45564" />
  <path d="M112 104Q155 99 222 104Zm219 0 40-8 15-12 14-2v22Z" fill="#693c58" />
</g>`,
    "lavender-water": `<linearGradient id="lavender-water" x2="0" y2="1">
  <stop stop-color="#edacc1" /><stop offset="1" stop-color="#726fae" />
</linearGradient>`,
    "violet-bridge": `<g id="violet-bridge">
  <path d="M188 67Q221 46 243 49T310 42Q365 31 400 34V86H184Z" fill="#9c94c9" opacity=".63" />
  <circle cx="310" cy="33" r="22" fill="#ffe5df" opacity=".28" /><circle cx="310" cy="33" r="14" fill="#ffeacc" />
  <g fill="#736eac">
    <path d="M183 89V82h1V63h4V42h12v10h7V36h8v11h6v24h9V55h12V41l8-5h4v22h16v6h6V51h10V64h9V54h8v8h5V49h8v6h12V41h13V29h10v25h10V39h8v-9h10V16h9v28h14v42Z" />
    <path d="m208 37 1.5-13L211 37zm170-20 3-12 2 12Z" />
  </g>
  <path d="M181 86V81h4V65h5v2h8V54h13v9h16V51h12V67h21V49h7v10h8v7h14v-6h8v6h30V56h15V45h11v8h17V40h14v12h16V86Z" fill="#524f87" />
  <g stroke="#ffd7ab" stroke-dasharray="1.5 3" stroke-width="2">
    <path d="M189 47h9m-9 5h9m3 9h8m-8-4h8m21 0h9m-9 4h6m11-15h5m9 16h9m46-4h6m7-10h6m8-15h4m-3 6h5m-3 10h7m20-3h11m-11 5h11m-4-28h6m-6 6h6m-6 5h6" />
  </g>
  <path d="M16 104C94 100 181 111 190 78H400V104Z" fill="url(#lavender-water)" />
  <g fill="none" stroke-linecap="round" stroke="#ffd6b5">
    <path d="M300 81h16m-21 4h24m-14 4h7m-12 4h13m-7 4h9m-45-12h7m-14 5h8m95-7h16m-13 4h5m-187-4h6m42 15h13" />
  </g>
  <path d="M181 89Q192 80 223 72L400 64V69L224 77Q193 83 181 95Z" fill="#343861" />
  <g stroke="#39385f" fill="none">
    <path d="M181 80Q223 65 235 29 263 77 327 57 351 49 362 25 373 44 400 51" stroke-width="2" />
    <path d="M235 27v62m127-67v62" stroke-width="5" />
    <path d="M235 37v14m127-19v14" stroke="#62598a" stroke-width="2" />
    <path d="M202 65v11m12-20v19m10-28v28m23-31v30m11-22v21m11-16v15m11-11v11m11-11v10m11-10v10m11-11v10m11-12v10m11-15v15m11-22v21m8-31v31m18-29v28m11-22v21m11-16v16" opacity=".75" />
  </g>
  <path d="M188 80Q205 75 238 71L400 63" fill="none" stroke="#ffdf9c" stroke-width="1.5" stroke-dasharray="2 4" />
  <circle cx="235" cy="27" r="1.6" fill="#ffbd86" /><circle cx="362" cy="22" r="1.6" fill="#ffbd86" />
  <path d="M86 104C171 103 184 97 214 86L228 104ZM312 104Q363 92 400 89V104Z" fill="#353359" />
  <use href="#spark" x="269" y="23" color="#fff4e9" />
  <use href="#spark" transform="translate(179 21) scale(.5)" color="#fff4e9" />
</g>`,
    "snow-fir": `<g id="snow-fir">
  <use href="#fir" />
  <path d="M0 0-6 16l4-3 2 1 4-1 2 3Zm-4 16-6 13 5-4 4 1 4-2 7 5-6-10-1 2-5 1Z" fill="#edf6ff" />
  <path d="M-7 31-14 44l8-6 4 1 5-2 4 2 7 5-6-11-3 1-4-2-5 2Z" fill="#c5dff8" />
</g>`,
    "winter-cottage": `<g id="winter-cottage">
  <circle cx="286" cy="28" r="24" fill="#fff" opacity=".18" /><circle cx="286" cy="28" r="16" fill="#fff6d9" />
  <path d="M98 104 171 99 193 80 216 38 238 51 261 30 287 55 311 44 345 62 377 33 400 52V104Z" fill="#9dbadd" />
  <path d="M196.6 62 216 38 238 51 225 48 221 53 215 47 206 58 203 55ZM231 61 261 30 287 55 269 46 268 52 259 41 244 59 245 52Z" fill="#ebf5ff" />
  <path d="M153 103C196 99 207 61 254 65T331 59Q369 44 400 42V104H124Z" fill="#7396c0" />
  <g color="#527ca4">
    <use href="#fir" transform="translate(219 53) scale(.53)" /><use href="#fir" transform="translate(228 47) scale(.68)" />
    <use href="#fir" transform="translate(243 54) scale(.51)" /><use href="#fir" transform="translate(281 47) scale(.69)" />
    <use href="#fir" transform="translate(352 41) scale(.72)" /><use href="#fir" transform="translate(368 35) scale(.94)" />
  </g>
  <path d="M12 104C147 101 175 110 205 79T310 73Q365 64 400 72V104Z" fill="#dcf0ff" />
  <path d="M118 104Q162 101 211 93T304 88Q344 75 400 82V104Z" fill="#b3cee8" />
  <path d="M325 46C341 31 312 34 330 18Q320 32 333 33 349 38 325 46" fill="white" opacity=".62" />
  <g transform="translate(285 44)">
    <path d="M1 20 19 2H48L64 20v16H1Z" fill="#b2745c" />
    <path d="M36 18H64V36H36Z" fill="#7d4a46" />
    <path d="M40-3h7v13h-7Z" fill="#81554d" />
    <path d="M-5 21 17 0h31l20 21H35L17 5 0 22Z" fill="#3e4f71" />
    <path d="M-5 18 15-1h34l17 18H36L17 1-3 19Z" fill="#fff" />
    <path d="M6 23h8v13H6zm13-3h10v9H19zm23 2h7v7h-7zm11 0h7v7h-7Z" fill="#ffcf68" />
    <path d="M24 20v9m-5-5h10" stroke="#b37049" stroke-width="1.2" />
    <circle cx="24" cy="24" r="11" fill="#ffc853" opacity=".18" />
  </g>
  <g color="#315d83"><use href="#snow-fir" transform="translate(259 36) scale(1.09)" /><use href="#snow-fir" transform="translate(278 57) scale(.65)" /></g>
  <path d="M186 104Q260 72 312 82T400 76V104Z" fill="#f2fbff" />
  <path d="M228 104Q273 93 298 92C335 88 283 86 294 80Q271 86 304 88C287 91 247 89 207 104Z" fill="#9bbde2" />
  <path d="M279 104Q337 83 400 92V104Z" fill="#85abd3" />
  <g color="#244668"><use href="#snow-fir" transform="translate(354 47) scale(.98)" /><use href="#snow-fir" transform="translate(383 15) scale(1.76)" /></g>
  <path d="M326 104Q345 90 400 94V104Z" fill="#fbfdff" />
  <g fill="#fff">
    <circle cx="187" cy="35" r="1.6" /><circle cx="204" cy="15" r="1.15" /><circle cx="228" cy="22" r="1.8" />
    <circle cx="250" cy="9" r="1.15" /><circle cx="256" cy="58" r="1.4" /><circle cx="209" cy="60" r="1.2" />
    <circle cx="313" cy="17" r="1.8" /><circle cx="371" cy="11" r="1.35" /><circle cx="354" cy="29" r="2" />
    <circle cx="395" cy="41" r="1.65" /><circle cx="368" cy="70" r="1.55" /><circle cx="243" cy="79" r="1.3" />
  </g>
</g>`,
    "meteor": `<linearGradient id="meteor" x1="0" y1="1" x2="1" y2="0">
  <stop stop-color="#fffcdd" /><stop offset="1" stop-color="#fff" stop-opacity="0" />
</linearGradient>`,
    "camp-light": `<radialGradient id="camp-light"><stop stop-color="#ffb541" stop-opacity=".66" /><stop offset="1" stop-color="#ffa243" stop-opacity="0" /></radialGradient>`,
    "star-camp": `<g id="star-camp">
  <use href="#stardust" />
  <path d="M287 33 356 0 289 35Z" fill="url(#meteor)" />
  <circle cx="288" cy="34" r="1.4" fill="#fffcec" />
  <path d="M207 29 253 4 208 30Z" fill="url(#meteor)" />
  <g fill="#ffe4cf">
    <circle cx="227" cy="55" r=".7" /><circle cx="241" cy="38" r="1.1" /><circle cx="273" cy="41" r=".8" />
    <circle cx="286" cy="18" r="1.2" /><circle cx="311" cy="19" r=".55" /><circle cx="317" cy="34" r=".6" />
    <circle cx="340" cy="38" r=".9" /><circle cx="371" cy="27" r=".7" /><circle cx="397" cy="43" r="1" />
  </g>
  <path d="M13 104 57 99 118 101 178 97 190 81 219 56 233 60 271 40 288 51 309 47 348 60 385 47 400 48V104Z" fill="#846faf" />
  <path d="M121 104 178 98 192 80 227 54 261 73 315 51 360 73 400 69V104Z" fill="#524b8c" />
  <path d="M128 104Q205 100 243 72L279 60 305 69 346 62 400 50V104" fill="#363862" />
  <g color="#282e56"><use href="#fir" transform="translate(187 64) scale(.53)" /><use href="#fir" transform="translate(202 46) scale(.92)" />
    <use href="#fir" transform="translate(218 63) scale(.6)" /><use href="#fir" transform="translate(237 56) scale(.7)" />
    <use href="#fir" transform="translate(360 33) scale(1.1)" /></g>
  <path d="M63 104Q174 105 234 84T304 80L400 75V104Z" fill="#252447" />
  <ellipse cx="298" cy="81" rx="55" ry="33" fill="url(#camp-light)" />
  <path d="M275 84 302 49 334 53 358 85Z" fill="#ffb53d" />
  <path d="M275 84 302 49 316 85Z" fill="#ffdf78" />
  <path d="M286 84 301 59 306 84Z" fill="#ce6541" />
  <path d="M301 49 303 44m-34 42 34-39 15 39M333 49l31 37M273 85h87" fill="none" stroke="#292341" stroke-width="1.7" stroke-linecap="round" />
  <path d="m324 64 10 1 6 9h-11Z" fill="#ffdb77" />
  <circle cx="256" cy="83" r="19" fill="url(#camp-light)" />
  <path d="M253 88Q248 83 254 78q-1 4 2 3l2-9q9 16 0 16Z" fill="#ff9346" />
  <path d="M255 88q-1-5 3-8l2 8Z" fill="#fff6a4" />
  <path d="m250 88 13 2m-12 0 12-3" stroke="#552f38" stroke-width="2" stroke-linecap="round" />
  <path d="M126 104Q177 89 230 94T343 92Q377 88 400 79V104" fill="#171c37" />
  <g color="#171c37"><use href="#fir" transform="translate(379 13) scale(1.8)" /><use href="#fir" transform="translate(351 57) scale(.95)" />
    <use href="#fir" transform="translate(183 63) scale(.94)" /></g>
</g>`,
    "aurora-green": `<linearGradient id="aurora-green" gradientUnits="userSpaceOnUse" x1="190" y1="30" x2="195" y2="-12">
  <stop stop-color="#82ffd7" stop-opacity=".9" /><stop offset=".48" stop-color="#70efcd" stop-opacity=".37" /><stop offset="1" stop-color="#65ebe5" stop-opacity="0" />
</linearGradient>`,
    "aurora-mint": `<linearGradient id="aurora-mint" gradientUnits="userSpaceOnUse" x1="190" y1="40" x2="190" y2="-12">
  <stop stop-color="#d4ffbc" stop-opacity=".86" /><stop offset=".4" stop-color="#71f3db" stop-opacity=".5" /><stop offset="1" stop-color="#41dbdf" stop-opacity="0" />
</linearGradient>`,
    "fjord": `<linearGradient id="fjord" x2="0" y2="1"><stop stop-color="#5dbcbb" /><stop offset="1" stop-color="#1b5580" /></linearGradient>`,
    "whale-bay": `<g id="whale-bay">
  <path d="M204 24Q218 -6 246 21C302 60 319 -10 396 -11L400 -15V-72H278Q216 -30 204 24Z" fill="url(#aurora-green)" />
  <path d="M192 46Q225 12 242 32C296 60 311 65 352 25Q379 1 400 11V-72H275Q225 -27 192 46Z" fill="url(#aurora-mint)" opacity=".87" />
  <path d="M201 25Q215 13 236 32C287 64 315 49 362 8Q387 -9 400 4V-72H263Q231 -33 201 25Z" fill="url(#aurora-green)" opacity=".72" />
  <use href="#stardust" y="-5" />
  <path d="M66 104 199 100 209 80 221 57 242 66 266 50 308 68 337 55 356 60 383 41 400 52V104Z" fill="#35799a" />
  <path d="M214 69 221 57 239 66 225 62 221 61ZM245 59 266 50 295 63 275 58 264 54 257 59ZM362 56 383 41 400 52 388 49 382 46 374 54 373 51Z" fill="#9dd7e4" />
  <path d="M166 104 207 85 217 68 235 76 241 67 263 74 308 72 364 62 400 55V104H139Z" fill="#215579" />
  <path d="M8 104C83 91 202 122 222 75H400V104Z" fill="url(#fjord)" />
  <path d="M216 94q20-18 68-16l-62 5 31 3Zm41 0 96-13-40 10 49-4-46 10Z" fill="#5ce0cb" opacity=".42" />
  <g stroke="#c0f5ed" fill="none" stroke-linecap="round">
    <path d="M216 79h17m10 14h16m11-10h21m-9 5h32m-19 5h28m11-15h12m10 11h12m-39-5h8m-121 9h12" />
    <path d="M274 85q36-3 59 0m-19 4h9m-94 7h8" stroke-width="1.6" />
  </g>
  <path d="M294 85C300 75 293 66 283 63S266 55 262 42Q272 50 286 49C296 48 303 51 307 59Q319 42 334 45 339 46 343 42Q339 56 326 61C317 65 312 74 316 85Z" fill="#113657" />
  <path d="M266 47q5 10 19 14 14 5 17 22l-6 1q3-14-13-20-14-5-17-17" fill="#44889b" />
  <path d="M313 56q13-13 26-10-11 0-26 10Z" fill="#7acabf" />
  <g fill="#baf3e8"><circle cx="288" cy="75" r="1.3" /><circle cx="283" cy="79" r=".9" /><circle cx="320" cy="72" r=".95" /><circle cx="325" cy="75" r="1.35" />
    <path d="m288 82-5-3 9 3 2-4 5 5 9 2h-24Zm20 3q9-6 16-6l-4 3 9 2Z" /></g>
  <path d="M39 104Q139 99 193 95L227 104Zm288 0 36-10 17-17 20-5v32" fill="#173854" />
  <path d="M363 94 380 77 400 72v7l-16 2-6 8-5-2Z" fill="#6fb3bd" />
</g>`,
  };
  if(typeof module!=='undefined'&&module.exports)module.exports=layers;
  else root.HomeLayers=layers;
})(globalThis);
