"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var MonitoringService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonitoringService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const scraper_service_1 = require("./scraper.service");
const telegram_service_1 = require("./telegram.service");
const alert_engine_service_1 = require("./alert-engine.service");
const match_tracker_service_1 = require("./match-tracker.service");
let MonitoringService = MonitoringService_1 = class MonitoringService {
    scraperService;
    telegramService;
    alertEngine;
    matchTracker;
    logger = new common_1.Logger(MonitoringService_1.name);
    isRunning = false;
    lastRun = null;
    totalAlertsSet = 0;
    constructor(scraperService, telegramService, alertEngine, matchTracker) {
        this.scraperService = scraperService;
        this.telegramService = telegramService;
        this.alertEngine = alertEngine;
        this.matchTracker = matchTracker;
    }
    async handleCron() {
        if (this.isRunning) {
            this.logger.warn('⏳ Ciclo anterior ainda em execução - pulando...');
            return;
        }
        this.isRunning = true;
        this.lastRun = new Date();
        try {
            await this.monitorMatches();
        }
        catch (error) {
            this.logger.error(`❌ Erro no ciclo de monitoramento: ${error.message}`);
        }
        finally {
            this.isRunning = false;
        }
    }
    async monitorMatches() {
        this.logger.log('════════════════════════════════════════════════');
        this.logger.log(`⚡ Iniciando novo ciclo de monitoramento`);
        this.logger.log(`🕐 ${new Date().toLocaleString('pt-BR')}`);
        this.logger.log('════════════════════════════════════════════════');
        const matches = await this.scraperService.scrapeMatches();
        if (matches.length === 0) {
            this.logger.warn('⚠️ Nenhuma partida ao vivo encontrada');
            return;
        }
        const currentMatchKeys = new Set();
        for (const match of matches) {
            currentMatchKeys.add(this.matchTracker.generateMatchKey(match));
        }
        for (const match of matches) {
            const matchKey = this.matchTracker.generateMatchKey(match);
            if (this.matchTracker.isTracked(matchKey)) {
                await this.handleTrackedMatch(matchKey, match);
            }
            else {
                await this.handleNewMatch(match, matchKey);
            }
        }
        this.matchTracker.removeFinishedMatches(currentMatchKeys);
        const scraperStats = this.scraperService.getStats();
        const trackerStats = this.matchTracker.getStats();
        this.logger.log('');
        this.logger.log('📊 ESTATÍSTICAS DO CICLO:');
        this.logger.log(`   Partidas ao vivo: ${matches.length}`);
        this.logger.log(`   Partidas rastreadas: ${trackerStats.totalTracked}`);
        this.logger.log(`   Alertas enviados (total): ${this.totalAlertsSet}`);
        this.logger.log(`   Ciclos do scraper: ${scraperStats.cycleCount}`);
        this.logger.log('════════════════════════════════════════════════\n');
    }
    async handleNewMatch(match, matchKey) {
        if (!this.alertEngine.shouldAlert(match)) {
            return;
        }
        this.logger.log(`🚨 NOVA PARTIDA ATENDE CRITÉRIOS: ${matchKey}`);
        const message = this.alertEngine.formatInitialMessage(match);
        const messageId = await this.telegramService.sendMessage(message);
        if (messageId) {
            this.matchTracker.addMatch(match, messageId);
            this.totalAlertsSet++;
            this.logger.log(`✅ Alerta enviado e partida adicionada ao rastreamento`);
        }
        else {
            this.logger.error(`❌ Falha ao enviar alerta para ${matchKey}`);
        }
    }
    async handleTrackedMatch(matchKey, currentMatch) {
        const newEvents = this.matchTracker.detectNewEvents(matchKey, currentMatch);
        if (newEvents.length === 0) {
            return;
        }
        this.logger.log(`🔔 Novos eventos detectados em ${matchKey}`);
        this.matchTracker.updateMatch(matchKey, currentMatch, newEvents);
        const trackedMatch = this.matchTracker.getMatch(matchKey);
        if (!trackedMatch)
            return;
        const updatedMessage = this.alertEngine.formatUpdatedMessage(trackedMatch.dadosFixos, currentMatch, trackedMatch.eventos);
        const success = await this.telegramService.editMessage(trackedMatch.messageId, updatedMessage);
        if (success) {
            this.logger.log(`✏️ Mensagem atualizada com sucesso para ${matchKey}`);
        }
        else {
            this.logger.error(`❌ Falha ao atualizar mensagem para ${matchKey}`);
        }
    }
    getStatus() {
        const scraperStats = this.scraperService.getStats();
        const trackerStats = this.matchTracker.getStats();
        return {
            status: 'running',
            isRunning: this.isRunning,
            lastRun: this.lastRun,
            uptime: process.uptime(),
            totalAlertsSet: this.totalAlertsSet,
            scraper: scraperStats,
            tracker: trackerStats,
        };
    }
};
exports.MonitoringService = MonitoringService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_MINUTE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MonitoringService.prototype, "handleCron", null);
exports.MonitoringService = MonitoringService = MonitoringService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [scraper_service_1.ScraperService,
        telegram_service_1.TelegramService,
        alert_engine_service_1.AlertEngineService,
        match_tracker_service_1.MatchTrackerService])
], MonitoringService);
//# sourceMappingURL=monitoring.service.js.map