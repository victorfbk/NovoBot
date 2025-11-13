"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AlertEngineService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertEngineService = void 0;
const common_1 = require("@nestjs/common");
let AlertEngineService = AlertEngineService_1 = class AlertEngineService {
    logger = new common_1.Logger(AlertEngineService_1.name);
    MIN_MINUTE = 59;
    MAX_MINUTE = 65;
    MIN_ATTACK_RATE = 0.9;
    calculateAttackRate(attacks, minute) {
        if (minute === 0)
            return 0;
        return attacks / minute;
    }
    shouldAlert(match) {
        if (match.minute === null || match.minute < this.MIN_MINUTE || match.minute > this.MAX_MINUTE) {
            return false;
        }
        const mediaHome = this.calculateAttackRate(match.attackHome, match.minute);
        const mediaAway = this.calculateAttackRate(match.attackAway, match.minute);
        this.logger.debug(`🔍 ${match.homeTeam} vs ${match.awayTeam} | ` +
            `Min: ${match.minute} | Placar: ${match.scoreHomeTeam}-${match.scoreAwayTeam} | ` +
            `Média Home: ${mediaHome.toFixed(2)} | Média Away: ${mediaAway.toFixed(2)}`);
        const empate = match.scoreHomeTeam === match.scoreAwayTeam;
        const atendeEmpate = empate && (mediaHome >= this.MIN_ATTACK_RATE || mediaAway >= this.MIN_ATTACK_RATE);
        const diff = Math.abs(match.scoreHomeTeam - match.scoreAwayTeam);
        const diff1 = diff === 1;
        const perdedorAtacante = (match.scoreHomeTeam < match.scoreAwayTeam && mediaHome >= this.MIN_ATTACK_RATE) ||
            (match.scoreAwayTeam < match.scoreHomeTeam && mediaAway >= this.MIN_ATTACK_RATE);
        const atendeDiff1 = diff1 && perdedorAtacante;
        const shouldAlert = atendeEmpate || atendeDiff1;
        if (shouldAlert) {
            this.logger.log(`🎯 CRITÉRIOS ATENDIDOS: ${match.homeTeam} vs ${match.awayTeam} | ` +
                `Empate: ${atendeEmpate} | Diff1: ${atendeDiff1}`);
        }
        return shouldAlert;
    }
    formatInitialMessage(match) {
        const timeComMaisAtaques = match.attackHome > match.attackAway ? match.homeTeam : match.awayTeam;
        const homeTeamDisplay = match.homeTeam === timeComMaisAtaques
            ? `${match.homeTeam} 🔥`
            : match.homeTeam;
        const awayTeamDisplay = match.awayTeam === timeComMaisAtaques
            ? `${match.awayTeam} 🔥`
            : match.awayTeam;
        return (`🏆 <b>${match.league}</b>\n` +
            `⚔️ <b>${homeTeamDisplay}</b> vs <b>${awayTeamDisplay}</b>\n` +
            `⏱️ Minuto: <b>${match.minute}</b>\n` +
            `📊 Placar Inicial: <b>${match.scoreHomeTeam} x ${match.scoreAwayTeam}</b>\n` +
            `🚀 Ataques perigosos: <b>${match.attackHome} - ${match.attackAway}</b>\n` +
            `🚩 Escanteios Iniciais: <b>${match.cornerHome} - ${match.cornerAway}</b>`);
    }
    formatUpdatedMessage(dadosFixos, match, eventos) {
        const timeComMaisAtaques = match.attackHome > match.attackAway ? match.homeTeam : match.awayTeam;
        const homeTeamDisplay = match.homeTeam === timeComMaisAtaques
            ? `${match.homeTeam} 🔥`
            : match.homeTeam;
        const awayTeamDisplay = match.awayTeam === timeComMaisAtaques
            ? `${match.awayTeam} 🔥`
            : match.awayTeam;
        let message = (`🏆 <b>${match.league}</b>\n` +
            `⚔️ <b>${homeTeamDisplay}</b> vs <b>${awayTeamDisplay}</b>\n` +
            `⏱️ Minuto: <b>${dadosFixos.minuto}</b>\n` +
            `📊 Placar Inicial: <b>${dadosFixos.placarInicial}</b>\n` +
            `🚀 Ataques perigosos: <b>${dadosFixos.ataquesIniciais}</b>\n` +
            `🚩 Escanteios Iniciais: <b>${dadosFixos.escanteiosIniciais}</b>`);
        if (eventos.length > 0) {
            message += '\n\n';
            for (const evento of eventos) {
                if (evento.tipo === '⚽') {
                    message += `⚽ <b>${evento.minuto}</b> ${evento.placar} ✅\n`;
                }
                else if (evento.tipo === '🚩') {
                    message += `🚩 <b>${evento.minuto}</b>  ✅\n`;
                }
            }
        }
        return message;
    }
};
exports.AlertEngineService = AlertEngineService;
exports.AlertEngineService = AlertEngineService = AlertEngineService_1 = __decorate([
    (0, common_1.Injectable)()
], AlertEngineService);
//# sourceMappingURL=alert-engine.service.js.map