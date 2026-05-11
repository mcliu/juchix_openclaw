import { getConfig } from "./api.js";
const CONFIG_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CONFIG_CACHE_INITIAL_RETRY_MS = 2_000;
const CONFIG_CACHE_MAX_RETRY_MS = 60 * 60 * 1000;
/**
 * Per-user getConfig cache with periodic random refresh (within 24h) and
 * exponential-backoff retry (up to 1h) on failure.
 */
export class WeixinConfigManager {
    apiOpts;
    log;
    cache = new Map();
    inflightRefreshes = new Map();
    constructor(apiOpts, log) {
        this.apiOpts = apiOpts;
        this.log = log;
    }
    ensureEntry(userId, now) {
        const existing = this.cache.get(userId);
        if (existing)
            return existing;
        const created = {
            config: { typingTicket: "" },
            everSucceeded: false,
            nextFetchAt: now + CONFIG_CACHE_INITIAL_RETRY_MS,
            retryDelayMs: CONFIG_CACHE_INITIAL_RETRY_MS,
        };
        this.cache.set(userId, created);
        return created;
    }
    async refreshForUser(userId, contextToken) {
        const now = Date.now();
        const entry = this.ensureEntry(userId, now);
        let fetchOk = false;
        try {
            const resp = await getConfig({
                baseUrl: this.apiOpts.baseUrl,
                token: this.apiOpts.token,
                ilinkUserId: userId,
                contextToken,
            });
            if (resp.ret === 0) {
                this.cache.set(userId, {
                    config: { typingTicket: resp.typing_ticket ?? "" },
                    everSucceeded: true,
                    nextFetchAt: now + Math.random() * CONFIG_CACHE_TTL_MS,
                    retryDelayMs: CONFIG_CACHE_INITIAL_RETRY_MS,
                });
                this.log(`[weixin] config ${entry.everSucceeded ? "refreshed" : "cached"} for ${userId}`);
                fetchOk = true;
            }
        }
        catch (err) {
            this.log(`[weixin] getConfig failed for ${userId} (ignored): ${String(err)}`);
        }
        if (!fetchOk) {
            const nextDelay = Math.min(entry.retryDelayMs * 2, CONFIG_CACHE_MAX_RETRY_MS);
            entry.nextFetchAt = now + entry.retryDelayMs;
            entry.retryDelayMs = nextDelay;
        }
    }
    triggerRefresh(userId, contextToken) {
        if (this.inflightRefreshes.has(userId))
            return;
        const refresh = this.refreshForUser(userId, contextToken)
            .catch(() => { })
            .finally(() => {
            if (this.inflightRefreshes.get(userId) === refresh) {
                this.inflightRefreshes.delete(userId);
            }
        });
        this.inflightRefreshes.set(userId, refresh);
    }
    async getForUser(userId, contextToken) {
        const now = Date.now();
        const existing = this.cache.get(userId);
        const entry = existing ?? this.ensureEntry(userId, now);
        if (!existing || now >= entry.nextFetchAt) {
            this.triggerRefresh(userId, contextToken);
        }
        return entry.config;
    }
}
//# sourceMappingURL=config-cache.js.map