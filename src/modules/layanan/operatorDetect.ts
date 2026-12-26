const PREFIX_RULES: { operator: string; prefixes: string[] }[] = [
  {
    operator: 'Telkomsel',
    prefixes: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'],
  },
  {
    operator: 'Indosat',
    prefixes: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'],
  },
  {
    operator: 'XL',
    prefixes: ['0817', '0818', '0819', '0859', '0877', '0878'],
  },
  {
    operator: 'Axis',
    prefixes: ['0831', '0832', '0833', '0838'],
  },
  {
    operator: 'Tri',
    prefixes: ['0895', '0896', '0897', '0898', '0899'],
  },
  {
    operator: 'Smartfren',
    prefixes: ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'],
  },
];

export function detectOperatorFromPhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('62')) {
    digits = '0' + digits.slice(2);
  }
  if (digits.length < 4) return null;
  const prefix4 = digits.slice(0, 4);

  for (const rule of PREFIX_RULES) {
    if (rule.prefixes.includes(prefix4)) {
      return rule.operator;
    }
  }
  return null;
}
