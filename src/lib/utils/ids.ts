export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

export function createRequestNumber(index: number): string {
  return `REQ-${String(1024 + index).padStart(4, "0")}`;
}

