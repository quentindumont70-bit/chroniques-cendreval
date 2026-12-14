export const OPENING_HOUND='v1';
export const PERFECT_GUARD_WINDOW=.24;
export const OPENING_WINDUP=.9;
export const FANG_NOTICE='Butin rare · Croc de la meute';
export type OpeningCue='windup'|'parry'|null;

export function openingCue(remaining:number):OpeningCue{
 return remaining<=0?null:remaining<PERFECT_GUARD_WINDOW?'parry':'windup';
}
