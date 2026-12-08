const STAMP = /^(\d{2}:\d{2}) /;

// 더 늦은 시각의 줄 앞에 끼워 넣는다. 시각 없는 줄은 건드리지 않는다.
export function insertLine(memo: string, line: string): string {
  const lines = memo.trim() ? memo.trimEnd().split("\n") : [];
  const time = line.slice(0, 5);
  const later = lines.findIndex((old) => (STAMP.exec(old)?.[1] ?? "") > time);
  lines.splice(later === -1 ? lines.length : later, 0, line);
  return lines.join("\n");
}
