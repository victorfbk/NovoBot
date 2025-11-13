
import { Injectable, Logger } from '@nestjs/common';
import { Match, TrackedMatch, MatchEvent } from '../types/match.interface';

@Injectable()
export class MatchTrackerService {
  private readonly logger = new Logger(MatchTrackerService.name);
  private readonly seenMatches = new Map<string, TrackedMatch>();

  /**
   * Gera uma chave única para a partida
   */
  generateMatchKey(match: Match): string {
    return `${match.homeTeam}-${match.awayTeam}-${match.league}`;
  }

  /**
   * Verifica se a partida já foi alertada
   */
  isTracked(matchKey: string): boolean {
    return this.seenMatches.has(matchKey);
  }

  /**
   * Adiciona uma nova partida ao rastreamento
   */
  addMatch(match: Match, messageId: number): void {
    const matchKey = this.generateMatchKey(match);
    
    const trackedMatch: TrackedMatch = {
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

  /**
   * Obtém uma partida rastreada
   */
  getMatch(matchKey: string): TrackedMatch | undefined {
    return this.seenMatches.get(matchKey);
  }

  /**
   * Detecta novos eventos (gols e escanteios) em uma partida
   */
  detectNewEvents(matchKey: string, currentMatch: Match): MatchEvent[] {
    const trackedMatch = this.seenMatches.get(matchKey);
    if (!trackedMatch) return [];

    const novosEventos: MatchEvent[] = [];

    // Detecta mudança no placar (gol)
    if (
      currentMatch.scoreHomeTeam !== trackedMatch.scoreHomeTeam ||
      currentMatch.scoreAwayTeam !== trackedMatch.scoreAwayTeam
    ) {
      novosEventos.push({
        tipo: '⚽',
        minuto: currentMatch.minute || 0,
        placar: `${currentMatch.scoreHomeTeam} x ${currentMatch.scoreAwayTeam}`,
      });
      this.logger.log(
        `⚽ GOL detectado em ${matchKey}: ${currentMatch.scoreHomeTeam}-${currentMatch.scoreAwayTeam}`
      );
    }

    // Detecta novos escanteios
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
      this.logger.log(
        `🚩 Novos escanteios em ${matchKey}: +${novosCornersHome} casa, +${novosCornersAway} fora`
      );
    }

    return novosEventos;
  }

  /**
   * Atualiza uma partida rastreada com novos dados e eventos
   */
  updateMatch(matchKey: string, currentMatch: Match, newEvents: MatchEvent[]): void {
    const trackedMatch = this.seenMatches.get(matchKey);
    if (!trackedMatch) return;

    // Atualiza dados atuais da partida
    Object.assign(trackedMatch, currentMatch);

    // Adiciona novos eventos
    trackedMatch.eventos.push(...newEvents);

    this.seenMatches.set(matchKey, trackedMatch);
  }

  /**
   * Remove partidas finalizadas do rastreamento
   */
  removeFinishedMatches(currentMatchKeys: Set<string>): void {
    const keysToRemove: string[] = [];

    for (const [matchKey, trackedMatch] of this.seenMatches.entries()) {
      // Remove se a partida não aparece mais no site ou minuto > 100
      if (!currentMatchKeys.has(matchKey) || trackedMatch.minute === null || trackedMatch.minute > 100) {
        keysToRemove.push(matchKey);
      }
    }

    for (const key of keysToRemove) {
      this.seenMatches.delete(key);
      this.logger.log(`🏁 Partida removida do rastreamento: ${key}`);
    }
  }

  /**
   * Retorna estatísticas do rastreamento
   */
  getStats() {
    return {
      totalTracked: this.seenMatches.size,
      matches: Array.from(this.seenMatches.keys()),
    };
  }
}
