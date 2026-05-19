export function formatCad(minor: number) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CAD' }).format(minor / 100);
}
