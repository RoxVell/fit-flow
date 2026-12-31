const rules = new Intl.PluralRules("ru");

export function countRu(n: number, one: string, few: string, many: string) {
  const category = rules.select(n);
  return `${n} ${category === "one" ? one : category === "few" ? few : many}`;
}
