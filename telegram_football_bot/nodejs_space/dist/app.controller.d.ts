import { AppService } from './app.service';
export declare class AppController {
    private readonly appService;
    constructor(appService: AppService);
    getHello(): string;
    getHealth(): {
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
