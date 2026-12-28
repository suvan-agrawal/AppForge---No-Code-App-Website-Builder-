package com.appforge.backend.publish;

import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * Fixed-window, in-memory limiter for anonymous writes. Simple and good enough for one server;
 * with several servers you would move the counters to Redis.
 */
@Component
public class RateLimiter {

    static final int MAX_PER_WINDOW = 30;
    static final long WINDOW_MS = 60_000;
    private static final int MAX_KEYS = 10_000;

    private record Window(long start, int count) {
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final Clock clock;

    public RateLimiter() {
        this(Clock.systemUTC());
    }

    RateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** @return true if the call is allowed */
    public boolean tryAcquire(String key) {
        long now = clock.millis();
        if (windows.size() > MAX_KEYS) {
            windows.entrySet().removeIf(e -> now - e.getValue().start() >= WINDOW_MS);
        }
        boolean[] allowed = {false};
        windows.compute(key, (k, w) -> {
            if (w == null || now - w.start() >= WINDOW_MS) {
                allowed[0] = true;
                return new Window(now, 1);
            }
            if (w.count() < MAX_PER_WINDOW) {
                allowed[0] = true;
                return new Window(w.start(), w.count() + 1);
            }
            return w;
        });
        return allowed[0];
    }
}
