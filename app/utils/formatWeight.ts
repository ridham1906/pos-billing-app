export function formatWeight(grams: number): string {
    const kg = grams / 1000;
    if (kg % 1 === 0) return `${kg}kg`;
    return `${kg.toFixed(3)}kg`;
}
