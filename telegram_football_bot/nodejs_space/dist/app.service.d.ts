import { MonitoringService } from './services/monitoring.service';
export declare class AppService {
    private readonly monitoringService;
    constructor(monitoringService: MonitoringService);
    getHello(): string;
    getHealthStatus(): {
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
