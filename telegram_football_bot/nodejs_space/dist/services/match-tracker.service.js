"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var MatchTrackerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MatchTrackerService = void 0;
const common_1 = require("@nestjs/common");
let MatchTrackerService = MatchTrackerService_1 = class MatchTrackerService {
    logger = new common_1.Logger(MatchTrackerService_1.name);
    seenMatches = new Map();
    generateMatchKey(match) {
        return `${match.homeTeam}-${match.awayTeam}-${match.league}`;
    }
    isTracked(matchKey) {
        return this.seenMatches.has(matchKey);
    }
    addMatch(match, messageId) {
        const matchKey = this.generateMatchKey(match);
        const trackedMatch = {
            ...match,
            messageId,
            eventos: [],
            dadosFixos: {
                placarInicial: `${match.scoreHomeTeam} x ${match.scoreAwayTeam}`,
                minuto: match.minute || 0,
                ataquesIniciais: `${match.attackHome} - ${match.attackAway}`,
                escanteiosIniciais: `${match.cornerHome} - ${match.cornerAway}`,
            },
        };
        this.seenMatches.set(matchKey, trackedMatch);
        this.logger.log(`➕ Partida adicionada ao rastreamento: ${matchKey}`);
    }
    getMatch(matchKey) {
        return this.seenMatches.get(matchKey);
    }
    detectNewEvents(matchKey, currentMatch) {
        const trackedMatch = this.seenMatches.get(matchKey);
        if (!trackedMatch)
            return [];
        const novosEventos = [];
        if (currentMatch.scoreHomeTeam !== trackedMatch.scoreHomeTeam ||
            currentMatch.scoreAwayTeam !== trackedMatch.scoreAwayTeam) {
            novosEventos.push({
                tipo: '⚽',
                minuto: currentMatch.minute || 0,
                placar: `${currentMatch.scoreHomeTeam} x ${currentMatch.scoreAwayTeam}`,
            });
            this.logger.log(`⚽ GOL detectado em ${matchKey}: ${currentMatch.scoreHomeTeam}-${currentMatch.scoreAwayTeam}`);
        }
        const novosCornersHome = currentMatch.cornerHome - trackedMatch.cornerHome;
        const novosCornersAway = currentMatch.cornerAway - trackedMatch.cornerAway;
        for (let i = 0; i < novosCornersHome; i++) {
            novosEventos.push({
                tipo: '🚩',
                minuto: currentMatch.minute || 0,
                placar: '',
            });
        }
        for (let i = 0; i < novosCornersAway; i++) {
            novosEventos.push({
                tipo: '🚩',
                minuto: currentMatch.minute || 0,
                placar: '',
            });
        }
        if (novosCornersHome > 0 || novosCornersAway > 0) {
            this.logger.log(`🚩 Novos escanteios em ${matchKey}: +${novosCornersHome} casa, +${novosCornersAway} fora`);
        }
        return novosEventos;
    }
    updateMatch(matchKey, currentMatch, newEvents) {
        const trackedMatch = this.seenMatches.get(matchKey);
        if (!trackedMatch)
            return;
        Object.assign(trackedMatch, currentMatch);
        trackedMatch.eventos.push(...newEvents);
        this.seenMatches.set(matchKey, trackedMatch);
    }
    removeFinishedMatches(currentMatchKeys) {
        const keysToRemove = [];
        for (const [matchKey, trackedMatch] of this.seenMatches.entries()) {
            if (!currentMatchKeys.has(matchKey) || trackedMatch.minute === null || trackedMatch.minute > 100) {
                keysToRemove.push(matchKey);
            }
        }
        for (const key of keysToRemove) {
            this.seenMatches.delete(key);
            this.logger.log(`🏁 Partida removida do rastreamento: ${key}`);
        }
    }
    getStats() {
        return {
            totalTracked: this.seenMatches.size,
            matches: Array.from(this.seenMatches.keys()),
        };
    }
};
exports.MatchTrackerService = MatchTrackerService;
exports.MatchTrackerService = MatchTrackerService = MatchTrackerService_1 = __decorate([
    (0, common_1.Injectable)()
], MatchTrackerService);
//# sourceMappingURL=match-tracker.service.js.map