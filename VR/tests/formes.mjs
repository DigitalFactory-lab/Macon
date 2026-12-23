// À importer en premier : les formes façonnées dans Blender se lisent sur le disque, comme la page les reçoit.
import {readFileSync} from 'node:fs'
const base=new URL('../',import.meta.url),{window:fenetre,fetch:reseau}=globalThis
globalThis.window??=globalThis
globalThis.fetch=async u=>/^[a-z]+:/.test(u)?reseau(u):new Response(readFileSync(new URL(String(u).split('?')[0],base)))
const adresse=readFileSync(new URL('tenue.js',base),'utf8').match(/modeles\.js\?v=[\w.]+/)[0]
export const {prets,forme,existe}=await import(new URL(adresse,base).href)
await prets
// Les tests retrouvent leur environnement d'origine.
globalThis.fetch=reseau
if(fenetre===undefined)delete globalThis.window
