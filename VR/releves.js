// Coordonnées de travail en mètres, dans un plan parallèle à la façade.
// Le zéro est la projection du coin extérieur de la dalle sur ce plan.
const stations = [
  { id: 'jardin', name: 'Jardin', room: 'Séjour', direction: -1, inside: 8.7, distance: 3.82 },
  { id: 'rue', name: 'Rue', room: 'Garage', direction: 1, inside: 1.85, distance: 3.48 }
]

const roundMM = x => Math.round(x * 1000) / 1000
export const lengthCM = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 1000) / 10
export const formatCM = n => n == null ? '—' : String(n).replace('.', ',') + ' cm'

function slabBounds(positions) {
  // Les deux grands triangles horizontaux du plancher donnent les angles réels.
  for (let i = 0; i < positions.length; i += 9) {
    if (positions[i+1] || positions[i+4] || positions[i+7]) continue
    const x = [positions[i], positions[i+3], positions[i+6]]
    const z = [positions[i+2], positions[i+5], positions[i+8]]
    if (Math.max(...x) - Math.min(...x) > 5 && Math.max(...z) - Math.min(...z) > 4) {
      return { left: Math.min(...x), right: Math.max(...x), garden: Math.min(...z), front: Math.max(...z) }
    }
  }
  throw Error('Angles de la dalle introuvables')
}

// Couper les triangles des blocs au milieu de chaque rang. Les deux arêtes
// les plus proches du vide de baie délimitent les tableaux de ce rang.
function section(blocks, station, height) {
  const { direction, corner, origin, inside } = station
  let left = -Infinity, right = Infinity, inset = Infinity
  for (let i = 0; i < blocks.length; i += 9) {
    const z = (corner - blocks[i+2]) * direction
    if (z < .14 || z > .36) continue
    const y0 = blocks[i+1], y1 = blocks[i+4], y2 = blocks[i+7]
    if (Math.min(y0, y1, y2) > height || Math.max(y0, y1, y2) < height) continue
    for (let j = 0; j < 9; j += 3) {
      const x = blocks[i+j]
      const depth = direction * (corner - blocks[i+j+2])
      // Écarter les retours du pignon et le refend, plus hauts que la façade.
      if (depth < .14 || depth > .36 || Math.abs(x - inside) > 1.60) continue
      inset = Math.min(inset, depth)
      if (x < inside) left = Math.max(left, x)
      if (x > inside) right = Math.min(right, x)
    }
  }
  if (!Number.isFinite(left + right)) return null
  const ends = [left, right].map(x => roundMM((x-origin)*direction)).sort((a,b) => a-b)
  return { near: ends[0], far: ends[1], inset: roundMM(inset) }
}

export function surveys(slab, blocks) {
  const bounds = slabBounds(slab)
  return stations.map(spec => {
    const garden = spec.id === 'jardin'
    const site = {
      ...spec,
      corner: garden ? bounds.garden : bounds.front,
      origin: garden ? bounds.right : bounds.left
    }
    const rows = []
    for (let i = 0; i < 12; i++) {
      const row = section(blocks, site, .1 + .2*i)
      if (!row) break
      rows.push(row)
    }
    if (rows.length < 6 || rows.some(row => row.near <= 0 || row.far <= row.near)) {
      throw Error('Tableaux introuvables côté ' + site.name.toLowerCase())
    }
    const marks = []
    for (const [level, y] of [['bas', .30], ['haut', 1.10]]) {
      const row = rows[Math.floor(y/.2)]
      for (const [edge, x] of [['angle', 0], ['proche', row.near], ['loin', row.far]]) {
        marks.push({ level, edge, x, y })
      }
    }
    const center = rows[1].far/2
    const targetX = site.origin + site.direction*center
    const planeZ = site.corner - site.direction*(rows[1].inset - .022)
    const station = [targetX, -site.corner - site.direction*site.distance, -.115, targetX, -planeZ]
    return { ...site, rows, marks, center, planeZ, station }
  })
}

export function aim(site, x, y, radius = .14) {
  if (!Number.isFinite(x+y)) return null
  if (site.autonomous) {
    // Capture latérale du bord réel du rang visé. Aucune hauteur prédéfinie.
    const row=site.rows[Math.floor(y/.2)]
    if(!row || x < -radius || x>row.far+1) return null
    const band=Math.min(.11,radius*.72)
    if(Math.abs(x)<=band && y<=1.32) return {x:0,y,edge:'angle'}
    if(Math.abs(x-row.near)<=band) return {x:row.near,y,edge:'proche'}
    if(Math.abs(x-row.far)<=band) return {x:row.far,y,edge:'loin'}
    if(x<row.inset)return null
    return {x,y,gap:x>row.near && x<row.far}
  }
  const mark = site.marks.find(p => Math.hypot(p.x-x, p.y-y) <= radius)
  if (mark) return mark
  const row = site.rows[Math.floor(y/.2)]
  if (!row || x < -.04 || x > row.far + (site.id === 'jardin' ? .85 : .95)) return null
  if (Math.abs(x) < .04 && y <= 1.32) return { x: 0, y }
  if (x < row.inset) return null
  // On peut déployer le ruban dans le vide, mais son extrémité doit toucher le mur.
  if (Math.abs(x - row.near) <= .045) x = row.near
  if (Math.abs(x - row.far) <= .045) x = row.far
  return { x, y, gap: x > row.near && x < row.far }
}

function target(a, b) {
  if (!a.level || a.level !== b.level || a.edge === b.edge) return null
  const edges = [a.edge, b.edge]
  if (!edges.includes('proche')) return null
  return edges.includes('angle') ? 'angle' : a.level
}

function measuresFromCorner(a, b) {
  return (a.edge === 'angle' && b.edge === 'proche') || (a.edge === 'proche' && b.edge === 'angle')
}

export function makeMeter(autonomous=false,cue=()=>{}) {
  function level(p){
    // Tolérance de visée uniquement. Ne pas déplacer la mesure sur un autre rang.
    if(!autonomous || !p || !hook || end || !hook.edge || !p.edge ||
       p.edge===hook.edge || Math.abs(hook.y-p.y)>.08 ||
       Math.floor(hook.y/.2)!==Math.floor(p.y/.2))return p
    return {...p,y:hook.y}
  }
  let count=0
  // En autonomie, les prises sont des distances libres, jamais des réponses
  // aux trois contrôles du mode guidé. Chaque façade possède son historique.
  const history=[]
  let hook = null, end = null, hover = null, flash = '', last = null
  const recorded = { bas: null, haut: null, angle: null }
  function point(p) {
    if (hover !== p) flash = ''
    hover = level(p)
  }
  function clear() {
    if(hook)cue('rewind')
    hook = end = hover = last = null
    flash = ''
  }
  function reset() {
    count=0
    history.length=0
    clear()
    for (const key of Object.keys(recorded)) recorded[key] = null
  }
  function press(p) {
    point(p)
    p=hover
    if (!p || p.gap) {
      flash = autonomous?'Point hors du mur':'Vise un repère ou le mur'
      return false
    }
    if (!hook || end) {
      hook = p
      cue('hook')
      end = last = null
    } else {
      if (lengthCM(hook, p) < 2) {
        flash = 'Vise un autre point'
        return false
      }
      end = p
      cue('lock')
      if(autonomous){
        history.push({number:++count,value:lengthCM(hook,end)})
        if(history.length>3)history.shift()
      }
      last = autonomous?null:target(hook, end)
      if (last) recorded[last] = lengthCM(hook, end)
    }
    flash = ''
    return true
  }
  function state() {
    const cursor = end || hover
    const length = hook && cursor ? lengthCM(hook, cursor) : null
    const complete = !autonomous && Object.values(recorded).every(x => x !== null)
    let instruction = 'Choisis le premier point'
    if (hook) instruction = 'Vise le second point'
    if (end) {
      if (last) instruction = complete ? 'Comparez les trois relevés au plan' : 'Annonce la mesure au binôme'
      else if (Math.abs(hook.y-end.y) > .005) instruction = 'Mesure en biais · reprends de niveau'
      else instruction = 'Mesure libre · vise les repères pour la noter'
    }
    if (!end && hover?.gap) instruction = 'Vise le bord de l’ouverture'
    if(autonomous){
      if(end) instruction = measuresFromCorner(hook,end) && Math.abs(hook.y-end.y) <= .005
        ? 'N° '+count+' · Angle de dalle → bord proche'
        : 'Mesure n° '+count+' enregistrée'
      else if(hover?.edge === 'angle') instruction = 'Accroche sur le zéro de la mire'
      else if(hover?.gap) instruction = 'Vise le bord de l’ouverture'
      else instruction = hook ? 'Vise le point d’arrivée' : 'Choisis le point de départ'
    }
    return { hook, end, hover, length, recorded, history, last, complete, count, autonomous, instruction: flash || instruction }
  }
  return { point, press, state, clear, reset, preview:level }
}
