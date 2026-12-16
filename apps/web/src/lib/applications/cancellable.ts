export function runCancellable(
  start: (isCancelled: () => boolean) => void,
): () => void {
  let cancelled = false;
  start(() => cancelled);
  return () => {
    cancelled = true;
  };
}
