export const CARGOS: { value: string; label: string }[] = [
  { value: "medium_desenvolvimento", label: "Médium em desenvolvimento" },
  { value: "cambone", label: "Cambone" },
  { value: "medium_consagrado", label: "Médium consagrado" },
  { value: "oga", label: "Ogã" },
  { value: "oga_consagrado", label: "Ogã consagrado" },
  { value: "oga_desenvolvimento", label: "Ogã em desenvolvimento" },
  { value: "cambone_responsavel", label: "Cambone responsável" },
  { value: "pai_santo_dirigente", label: "Pai de Santo dirigente" },
  { value: "pai_santo", label: "Pai de Santo" },
  { value: "pai_pequeno", label: "Pai Pequeno" },
  { value: "mae_santo", label: "Mãe de Santo" },
  { value: "mae_pequena", label: "Mãe Pequena" },
];

export const ORIXAS = [
  "Oxalá", "Iemanjá", "Oxum", "Iansã", "Ogum", "Xangô",
  "Oxóssi", "Obaluaê", "Nanã", "Oxumaré", "Ewá", "Logunedé", "Ossaim", "Tempo",
];

export function cargoLabel(value: string | null | undefined) {
  return CARGOS.find((c) => c.value === value)?.label ?? "—";
}

export function calcAge(birth: string | null | undefined): number | null {
  if (!birth) return null;
  const b = new Date(birth);
  const d = new Date();
  let age = d.getFullYear() - b.getFullYear();
  const m = d.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && d.getDate() < b.getDate())) age--;
  return age;
}
