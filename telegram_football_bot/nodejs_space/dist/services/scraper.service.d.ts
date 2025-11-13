import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Match } from '../types/match.interface';
export declare class ScraperService implements OnModuleInit, OnModuleDestroy {
    private readonly logger;
    private browser;
    private page;
    private cycleCount;
    private consecutiveErrors;
    private readonly MAX_CYCLES_BEFORE_RESTART;
    private readonly MAX_CONSECUTIVE_ERRORS;
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    private findChromeExecutable;
    initBrowser(): Promise<void>;
    closeBrowser(): Promise<void>;
    restartBrowser(): Promise<void>;
    private navigateWithRetry;
    private waitForSelector;
    private clearCache;
    scrapeMatches(): Promise<Match[]>;
    getStats(): {
        cycleCount: number;
        consecutiveErrors: number;
        browserActive: boolean;
    };
}
