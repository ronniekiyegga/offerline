function isDisposableDatabaseName(name: string): boolean {
  return name === "test" || name === "e2e" || name.endsWith("_test") || name.endsWith("_e2e");
}

export function assertDisposableDatabaseName(url: string, purpose: string): string {
  const pathname = new URL(url).pathname;
  const database = pathname.startsWith("/") ? pathname.slice(1) : pathname;
  if (!isDisposableDatabaseName(database)) {
    throw new Error(`Refusing to use "${database}": ${purpose}`);
  }
  return database;
}
