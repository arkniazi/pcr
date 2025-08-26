interface RateLimitStore {
  [key: string]: {
    count: number
    resetTime: number
  }
}

const store: RateLimitStore = {}

export function rateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000 // 1 minute
): { success: boolean; remaining: number; resetTime: number } {
  const now = Date.now()
  const key = identifier

  // Clean up old entries
  if (store[key] && store[key].resetTime <= now) {
    delete store[key]
  }

  // Initialize or get current state
  if (!store[key]) {
    store[key] = {
      count: 0,
      resetTime: now + windowMs,
    }
  }

  const current = store[key]
  
  if (current.count >= limit) {
    return {
      success: false,
      remaining: 0,
      resetTime: current.resetTime,
    }
  }

  // Increment counter
  current.count++

  return {
    success: true,
    remaining: Math.max(0, limit - current.count),
    resetTime: current.resetTime,
  }
}