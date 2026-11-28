export const routes=['H01','H02','A01','A03','A04','L01','L02','T09','J01','J04','D01','D02','D03','D04','E01','S01','S03','S04','S05'] as const;
export type Route=typeof routes[number];
export function resolve(hash:string):{route:Route;unavailable:boolean}{const k=hash.replace(/^#\/?/,'');return routes.includes(k as Route)?{route:k as Route,unavailable:false}:{route:'H01',unavailable:k!==''};}
