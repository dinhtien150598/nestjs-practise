/** Test/demonstration helper — resolve after `ms`. */
export function pipelineSleep(ms: number): Promise<number> {
  return new Promise((resolve) => setTimeout(() => resolve(ms), ms));
}
