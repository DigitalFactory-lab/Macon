// Dessins des fiches de la mission 01 : les dangers et les protections, sans montrer les vrais modèles du vestiaire.
const d=(...p)=>`<svg class="g" viewBox="0 0 48 48" aria-hidden="true">${p.map(c=>c[0]==='<'?c:`<path d="${c}"/>`).join('')}</svg>`
const scie=Array.from({length:14},(_,i)=>{const a=2*Math.PI*i/14-Math.PI/2,b=a+.35,q=(r,t)=>(24+r*Math.cos(t)).toFixed(1)+' '+(24+r*Math.sin(t)).toFixed(1);return (i?'L':'M')+q(19.5,a)+'L'+q(14.6,b)}).join('')+'Z'
export const dessins={
 blocs:d('M11 22h26v14H11ZM17 6v9M24 3v12M31 6v9','M16 43l-4 2M32 43l4 2M24 42v3'),
 engins:d('M5 34V22h13l7 9v3M8 22V9h11l4 14M34 7v27h10','<circle cx="12" cy="37" r="5"/>','<circle cx="27" cy="38" r="4"/>','M17 37h6'),
 sol:d('M4 42h40M27 42V29h15v13M34.500 29v13','M9 13h12M15 13v20l0 5M12.500 33 15 39l2.500-6'),
 projections:d('M24 5q9 12 9 18a9 9 0 0 1-18 0q0-6 9-18Z','M9 27q5 6 5 9.500a5 5 0 0 1-10 0Q4 33 9 27ZM39 27q5 6 5 9.500a5 5 0 0 1-10 0q0-3.500 5-9.500Z'),
 ciment:d('M12 7h24l4 7v28H8V14ZM8 14h32','M16 25h16M16 32h10'),
 poussiere:d('M13 33a8 8 0 0 1-1-16 12 12 0 0 1 23-2 9 9 0 0 1 1 18Z','<path d="M12 40h.01M20 38.500h.01M28 41h.01M36 39h.01M17 44h.01M32 45h.01M24 44.500h.01" stroke-width="3.6"/>'),
 eclats:d('M5 43V25h13l3 5 5-1 1 6 6 2v6Z','m27 24 5.500-1.500L31 28Zm9.500 5.500 6-.5-3 5Zm-10-14 1.500-6 4 4.500Zm11.500 1 3.500-5 2.500 5Z','m21 21-3-7'),
 bruit:d('M10 19a12 12 0 0 1 24 0c0 9-9 9-9 16a6 6 0 0 1-12 0','M27 19a5 5 0 0 0-10 0v2a4 4 0 1 1 0 8M39 12q4 7 0 14M44 8q6 11 0 22'),
 coupures:d(scie,'<circle cx="24" cy="24" r="4"/>'),
 casque:d('M8 31a16 16 0 0 1 32 0','M4 31h40v5H4ZM19 16v-4h10v4M19 16v9M29 16v9'),
 gilet:d('M16 6 8 11v32h32V11l-8-5-8 13Z','M24 19v24M8 28h16m0 0h16M8 35h32'),
 bottes:d('M14 5h14v20l11 6q5 2.500 5 9H14Z','M12 40h33v4H12ZM14 13h14M31 27l-3 6'),
 lunettes:d('M7 18h34a3 3 0 0 1 3 3v6a8 8 0 0 1-8 8h-3c-4 0-5-5-9-5s-5 5-9 5h-3a8 8 0 0 1-8-8v-6a3 3 0 0 1 3-3Z','M4 24H1m43 0h3M12 23.500h7M29 23.500h7'),
 masque:d('M17 14q7-6 14 0l4 12q0 11-11 13-11-2-11-13Z','<circle cx="10" cy="30" r="6.500"/>','<circle cx="38" cy="30" r="6.500"/>','M21 31h6M22 34.500h4M17 14 7 9m24 5 10-5M8 30h4m24 0h4'),
 coquilles:d('M9 27v-4a15 15 0 0 1 30 0v4','<rect x="5" y="25" width="9" height="15" rx="4"/>','<rect x="34" y="25" width="9" height="15" rx="4"/>'),
 gants:d('M15 43V31l-7-9a3 3 0 0 1 5-3.500l4 4.500V9a3 3 0 0 1 6 0v11-14a3 3 0 0 1 6 0v14-11a3 3 0 0 1 6 0v13-7a3 3 0 0 1 6 0v14q0 8-5 12v2Z','M15 37.500h21')
}
