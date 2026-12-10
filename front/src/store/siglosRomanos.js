/* =========================================================
   SIGLOS · 0 a 21
   ========================================================= */

export const SIGLOS = {
    "-5": "V a. C.",
    "-4": "IV a. C.",
    "-3": "III a. C.",
    "-2": "II a. C.",
    "-1": "I a. C.",
    0: "0",
    1: "I",
    2: "II",
    3: "III",
    4: "IV",
    5: "V",
    6: "VI",
    7: "VII",
    8: "VIII",
    9: "IX",
    10: "X",
    11: "XI",
    12: "XII",
    13: "XIII",
    14: "XIV",
    15: "XV",
    16: "XVI",
    17: "XVII",
    18: "XVIII",
    19: "XIX",
    20: "XX",
    21: "XXI",
};

/**
 * Devuelve el romano de un siglo (0–21).
 * Si no existe, devuelve el valor tal cual.
 */
export function sigloARomano(n) {
    return SIGLOS[n] ?? String(n);
}