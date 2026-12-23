import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'

// La lumière soignée du chantier est calculée pour une maquette précise. Si visite.dat ou releve.dat
// change, relancer sources/paysage (cuire, exporter_chantier) puis reporter ici la nouvelle empreinte.
// En attendant, les pages s'ouvrent avec l'ancienne lumière si le nombre de triangles a changé.
// Les empreintes comptent les retouches de sources/paysage/retouches.py (moins de deux centimètres, la lumière reste juste)
// et les deux seaux refaits par sources/paysage/seaux.py, qui recalcule aussi leur lumière.
const empreintes={visite:'804f74dc56a8a32c',releve:'e7788bf2a505cf46'}
const lire=f=>{const b=readFileSync(new URL('../'+f,import.meta.url));return b[0]===31&&b[1]===139?gunzipSync(b):b}
for(const [maquette,attendue] of Object.entries(empreintes))test('Chantier · la lumière correspond à la maquette '+maquette,()=>{
 const data=lire(maquette+'.dat'),hash=createHash('sha1')
 for(let i=0;i<data.length;i+=22)hash.update(data.subarray(i,i+18))
 assert.equal(lire(`chantier/lumiere-${maquette}.dat`).readUInt32LE(0),data.length/22,'nombre de triangles')
 assert.equal(hash.digest('hex').slice(0,16),attendue,'formes déplacées depuis le calcul de la lumière')
})
