"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const scraper_service_1 = require("./services/scraper.service");
const telegram_service_1 = require("./services/telegram.service");
const alert_engine_service_1 = require("./services/alert-engine.service");
const match_tracker_service_1 = require("./services/match-tracker.service");
const monitoring_service_1 = require("./services/monitoring.service");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [schedule_1.ScheduleModule.forRoot()],
        controllers: [app_controller_1.AppController],
        providers: [
            app_service_1.AppService,
            scraper_service_1.ScraperService,
            telegram_service_1.TelegramService,
            alert_engine_service_1.AlertEngineService,
            match_tracker_service_1.MatchTrackerService,
            monitoring_service_1.MonitoringService,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map