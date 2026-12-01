export interface RateLimiter {
  isAllowed(clientKey: string, nowMilliseconds: number): boolean;
}

export function createRateLimiter(maximumRequests: number, windowMilliseconds: number): RateLimiter {
  const requestTimesByClient = new Map<string, number[]>();

  return {
    isAllowed(clientKey: string, nowMilliseconds: number): boolean {
      const windowStart = nowMilliseconds - windowMilliseconds;
      const recentRequests = (requestTimesByClient.get(clientKey) ?? []).filter(
        (requestTime) => requestTime > windowStart
      );
      if (recentRequests.length >= maximumRequests) {
        requestTimesByClient.set(clientKey, recentRequests);
        return false;
      }
      recentRequests.push(nowMilliseconds);
      requestTimesByClient.set(clientKey, recentRequests);
      return true;
    },
  };
}
