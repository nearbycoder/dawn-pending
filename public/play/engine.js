// Adapter for Blood's C ABI. One live Wheel and one reusable Beam, no per-tick
// allocations. The browser cannot advance without the real Wasm module.
export const FIELDS = 'x y angle vx vy spin extension held ground event force nx ny contact hook side arc rack socket aligned won ticks launches catches high apex deepest falls last_drop bakery breakfast ward peak_ward jams misses cooldown bypass steps wet release shot held_ticks'.split(' ')
const RULES = 'sky width baker rim reach rackX rackBottom rackTop tooth fit terminal dt'.split(' ')
const BEAM = ['left', 'right', 'low', 'high', 'depth', 'kind']
const entry = new URL('dawn.wasm', import.meta.url)
export async function openGame(bytes) {
  if (!bytes) {
    const r = await fetch(entry)
    if (!r.ok) throw new Error('The clockwork could not be loaded.')
    bytes = await r.arrayBuffer()
  }
  const { instance: { exports: e } } = await WebAssembly.instantiate(bytes, {})
  e.__wasm_call_ctors?.()
  const addr = e.blood_alloc(512, 16) >>> 0
  const beam = e.blood_alloc(48, 16) >>> 0
  if (!addr || !beam) throw new Error('Not enough memory for the city.')
  const state = {}, view = new Float64Array(e.memory.buffer, addr, FIELDS.length)
  FIELDS.forEach((field, n) => Object.defineProperty(state, field, {enumerable:true, get:()=>view[n]}))
  const beams = Array.from({length:e.dawn_count()}, (_, i) => {
    e.dawn_beam(beam, i)
    const b = new Float64Array(e.memory.buffer, beam, BEAM.length)
    return Object.fromEntries(BEAM.map((k,j)=>[k,b[j]]))
  })
  const rules = Object.fromEntries(RULES.map((k,i)=>[k,e.dawn_rule(i)]))
  e.dawn_reset(addr)
  return {
    state, beams, rules,
    step(turn, rays) { e.dawn_step(addr,turn,+rays) },
    reset() { e.dawn_reset(addr) },
    snapshot() { return Array.from(view) },
    restore(data) {
      if (!Array.isArray(data) || data.length !== view.length || data.some(a=>!Number.isFinite(a))) return false
      const s = Object.fromEntries(FIELDS.map((k,i)=>[k,data[i]]))
      if (s.x < 0 || s.x > rules.width || s.y < -72 || s.y > rules.sky + 400 ||
          Math.abs(s.vx) > 1500 || Math.abs(s.vy) > 1600 || Math.abs(s.spin) > 100 ||
          Math.abs(s.angle) > Math.PI + .01 || s.extension < 0 || s.extension > 1 ||
          ![s.ground,s.hook,s.contact].every(i=>Number.isInteger(i)&&i>=-1&&i<beams.length) ||
          !Number.isInteger(s.ward) || s.ward<0 || s.ward>5 || s.ticks<0 || s.won) return false
      view.set(data)
      return true
    }
  }
}
