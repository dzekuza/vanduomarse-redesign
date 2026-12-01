/** Lithuanian letters to ASCII, so the text stays a 160-character GSM message ("Pirties ritualas" stays, "Nakvynė" becomes "Nakvyne"). */
export const ascii = (text: string) =>
  text
    .replace(/[ąĄ]/g, (c) => (c === "ą" ? "a" : "A"))
    .replace(/[čČ]/g, (c) => (c === "č" ? "c" : "C"))
    .replace(/[ęĘėĖ]/g, (c) => (c === "ę" || c === "ė" ? "e" : "E"))
    .replace(/[įĮ]/g, (c) => (c === "į" ? "i" : "I"))
    .replace(/[šŠ]/g, (c) => (c === "š" ? "s" : "S"))
    .replace(/[ųŲūŪ]/g, (c) => (c === "ų" || c === "ū" ? "u" : "U"))
    .replace(/[žŽ]/g, (c) => (c === "ž" ? "z" : "Z"))
    .replace(/[„“"]/g, "'")
    .replace(/[–—]/g, "-");
