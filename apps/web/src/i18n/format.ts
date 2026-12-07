/** A share from 0 to 100 as the language writes a percentage, rounded to a whole number: «60 %», «60%». */
export function percentOf(value: number, language: string): string {
  return new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0 }).format(
    Math.round(value) / 100,
  );
}
