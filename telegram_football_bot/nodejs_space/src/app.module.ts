
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ScraperService } from './services/scraper.service';
import { TelegramService } from './services/telegram.service';
import { AlertEngineService } from './services/alert-engine.service';
import { MatchTrackerService } from './services/match-tracker.service';
import { MonitoringService } from './services/monitoring.service';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [AppController],
  providers: [
    AppService,
    ScraperService,
    TelegramService,
    AlertEngineService,
    MatchTrackerService,
    MonitoringService,
  ],
})
export class AppModule {}
