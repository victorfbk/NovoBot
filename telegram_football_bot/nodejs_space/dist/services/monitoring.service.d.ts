import { ScraperService } from './scraper.service';
import { TelegramService } from './telegram.service';
import { AlertEngineService } from './alert-engine.service';
import { MatchTrackerService } from './match-tracker.service';
export declare class MonitoringService {
    private readonly scraperService;
    private readonly telegramService;
    private readonly alertEngine;
    private readonly matchTracker;
    private readonly logger;
    private isRunning;
    private lastRun;
    private totalAlertsSet;
    constructor(scraperService: ScraperService, telegramService: TelegramService, alertEngine: AlertEngineService, matchTracker: MatchTrackerService);
    handleCron(): Promise<void>;
    private monitorMatches;
    private handleNewMatch;
    private handleTrackedMatch;
    getStatus(): {
        status: string;
        isRunning: boolean;
        lastRun: Date | null;
        uptime: number;
        totalAlertsSet: number;
        scraper: {
            cycleCount: number;
            consecutiveErrors: number;
            browserActive: boolean;
        };
        tracker: {
            totalTracked: number;
            matches: string[];
        };
    };
}
