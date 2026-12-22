// Indian digit grouping, e.g. 1234567 -> 12,34,567
export function formatINR(value: number, decimals = 0): string {
  const [int, frac] = value.toFixed(decimals).split('.');
  const last3 = int.slice(-3);
  const rest = int.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3;
  return '₹' + grouped + (frac ? '.' + frac : '');
}
