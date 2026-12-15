// 04_cotton 10 s test timeline (identity: staging clock = voice clock). Words from the real voice (whisper + script align).
export const FPS = 30;
export const OLD_TOTAL = 300;
export const WORDS: [string, number, number][] = [["Godavari",0,0.57],["jillallo",0.57,1.12],["chala",1.12,1.74],["intlo,",1.74,2.39],["oka",2.35,2.58],["British",2.58,2.93],["engineer",2.93,3.38],["photo",3.38,3.72],["pooja",3.72,4.06],["room",4.06,4.23],["lo",4.23,4.41],["untundi.",4.41,4.63],["Devudi",5.08,5.55],["pakkane.",5.55,5.72],["Enduku?",6.44,6.87],["Oka",7.35,7.53],["Britisher",7.53,7.95],["ki",7.95,8.17],["intha",8.17,8.29],["gauravam",8.29,8.64],["enti?",8.64,9.07]];
export const CAPS: [number, number][] = [[0,1],[2,3],[4,5],[6,7],[8,9],[10,11],[12,13],[14,14],[15,16],[17,18],[19,20]];
export const SHOT_START: Record<string, number> = {"hook": 0, "pooja": 75, "twist": 180};
export const SHOT_REAL: Record<string, number> = {"hook": 0.0, "pooja": 2.5, "twist": 6.0};
export const WORDS_REAL = WORDS;
export const END_REAL = 10.0;
export const VOICE_END = 10.0;
export const WARP: [number, number][] = [[0, 0], [10, 10]];
export const warp = (t: number) => t;
