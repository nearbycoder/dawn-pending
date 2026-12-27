// Out-point (s), in/out ticks in the continuous Shutters replay,
// starting and ending crop centre X,Y,zoom. All footage comes from the player.
export const edits=[
  [2.40, 0,120, [.225,.584,2.4],[.34,.56,1.42]],
  [5, 120,269, [.34,.56,1.42],[.39,.56,1.53]],
  [8, 269,504, [.39,.56,1.53],[.53,.52,1]],
  [10.75, 660,937, [.695,.57,1.61],[.60,.54,1.42]],
  [12.60, 937,1160, [.60,.54,1.42],[.52,.54,1.1]],
  [15.60, 1750,2147, [.5,.5,1],[.5,.5,1]],
  [18.30, 3644,3992, [.43,.5,1.15],[.50,.51,1]],
  [20.87, 4764,5024, [.39,.55,1.2],[.42,.48,1.33]],
  [22.67, 5024,5265, [.42,.48,1.33],[.5,.5,2.42]],
  [26.53, 5265,5740, [.5,.5,1],[.5,.5,1]],
  [29.10, 5740,5937, [.48,.51,1.47],[.46,.57,1.8]],
  [31.70, 5937,6227, [.46,.57,1.8],[.5,.5,1.1]],
  [33.20, 10850,11037, [.5,.5,1.19],[.5,.5,1.54]],
  [35.35, 11037,11220, [.5,.5,1.54],[.54,.59,2.17]],
  [38.00, 11220,11535, [.51,.55,1.15],[.42,.55,1.06]],
  [40.93, 11535,11896, [.42,.55,1.06],[.45,.5,1.31]],
  [42.73, 11896,12059, [.45,.5,1.31],[.50,.5,1.83]],
  [43.60, 12059,12164, [.50,.5,1.83],[.50,.5,1.2]],
  [48, 12164,12164, [.5,.5,1],[.5,.5,1]],
]
export const fps=30
export const total=edits.at(-1)[0]*fps
const blend=f=>f*f*(3-2*f)

export function shot(frame){
  let start=0
  for(const [end,first,last,from,to] of edits){
    const finish=Math.round(end*fps)
    if(frame<finish){
      const p=(frame-start)/(finish-start)
      const [x,y,zoom]=from.map((v,i)=>v+(to[i]-v)*blend(p))
      return {tick:Math.round(first+(last-first)*p),x,y,zoom,at:frame/fps}
    }
    start=finish
  }
  throw Error('Frame outside the film')
}
