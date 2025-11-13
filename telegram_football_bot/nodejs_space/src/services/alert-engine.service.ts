
import { Injectable, Logger } from '@nestjs/common';
import { Match } from '../types/match.interface';

@Injectable()
export class AlertEngineService {
  private readonly logger = new Logger(AlertEngineService.name);
  private readonly MIN_MINUTE = 59;
  private readonly MAX_MINUTE = 65;
  private readonly MIN_ATTACK_RATE = 0.9;

  /**
   * Calcula a média de ataques perigosos por minuto
   */
  calculateAttackRate(attacks: number, minute: number): number {
    if (minute === 0) return 0;
    return attacks / minute;
  }

  /**
   * Verifica se uma partida atende aos critérios de alerta
   */
  shouldAlert(match: Match): boolean {
    // Critério 1: Partida deve estar na janela de tempo (59-65 minutos)
    if (match.minute === null || match.minute < this.MIN_MINUTE || match.minute > this.MAX_MINUTE) {
      return false;
    }

    // Calcula média de ataques por minuto para cada time
    const mediaHome = this.calculateAttackRate(match.attackHome, match.minute);
    const mediaAway = this.calculateAttackRate(match.attackAway, match.minute);

    this.logger.debug(
      `🔍 ${match.homeTeam} vs ${match.awayTeam} | ` +
      `Min: ${match.minute} | Placar: ${match.scoreHomeTeam}-${match.scoreAwayTeam} | ` +
      `Média Home: ${mediaHome.toFixed(2)} | Média Away: ${mediaAway.toFixed(2)}`
    );

    // Critério 2A: Empate com time atacante (média >= 0.9)
    const empate = match.scoreHomeTeam === match.scoreAwayTeam;
    const atendeEmpate = empate && (mediaHome >= this.MIN_ATTACK_RATE || mediaAway >= this.MIN_ATTACK_RATE);

    // Critério 2B: Diferença de 1 gol com time perdedor atacante
    const diff = Math.abs(match.scoreHomeTeam - match.scoreAwayTeam);
    const diff1 = diff === 1;
    const perdedorAtacante = 
      (match.scoreHomeTeam < match.scoreAwayTeam && mediaHome >= this.MIN_ATTACK_RATE) ||
      (match.scoreAwayTeam < match.scoreHomeTeam && mediaAway >= this.MIN_ATTACK_RATE);
    const atendeDiff1 = diff1 && perdedorAtacante;

    const shouldAlert = atendeEmpate || atendeDiff1;

    if (shouldAlert) {
      this.logger.log(
        `🎯 CRITÉRIOS ATENDIDOS: ${match.homeTeam} vs ${match.awayTeam} | ` +
        `Empate: ${atendeEmpate} | Diff1: ${atendeDiff1}`
      );
    }

    return shouldAlert;
  }

  /**
   * Formata a mensagem inicial de alerta
   */
  formatInitialMessage(match: Match): string {
    const timeComMaisAtaques = match.attackHome > match.attackAway ? match.homeTeam : match.awayTeam;
    
    const homeTeamDisplay = match.homeTeam === timeComMaisAtaques 
      ? `${match.homeTeam} 🔥` 
      : match.homeTeam;
    
    const awayTeamDisplay = match.awayTeam === timeComMaisAtaques 
      ? `${match.awayTeam} 🔥` 
      : match.awayTeam;

    return (
      `🏆 <b>${match.league}</b>\n` +
      `⚔️ <b>${homeTeamDisplay}</b> vs <b>${awayTeamDisplay}</b>\n` +
      `⏱️ Minuto: <b>${match.minute}</b>\n` +
      `📊 Placar Inicial: <b>${match.scoreHomeTeam} x ${match.scoreAwayTeam}</b>\n` +
      `🚀 Ataques perigosos: <b>${match.attackHome} - ${match.attackAway}</b>\n` +
      `🚩 Escanteios Iniciais: <b>${match.cornerHome} - ${match.cornerAway}</b>`
    );
  }

  /**
   * Formata a mensagem atualizada com novos eventos
   */
  formatUpdatedMessage(
    dadosFixos: any,
    match: Match,
    eventos: Array<{ tipo: string; minuto: number; placar: string }>
  ): string {
    const timeComMaisAtaques = match.attackHome > match.attackAway ? match.homeTeam : match.awayTeam;
    
    const homeTeamDisplay = match.homeTeam === timeComMaisAtaques 
      ? `${match.homeTeam} 🔥` 
      : match.homeTeam;
    
    const awayTeamDisplay = match.awayTeam === timeComMaisAtaques 
      ? `${match.awayTeam} 🔥` 
      : match.awayTeam;

    let message = (
      `🏆 <b>${match.league}</b>\n` +
      `⚔️ <b>${homeTeamDisplay}</b> vs <b>${awayTeamDisplay}</b>\n` +
      `⏱️ Minuto: <b>${dadosFixos.minuto}</b>\n` +
      `📊 Placar Inicial: <b>${dadosFixos.placarInicial}</b>\n` +
      `🚀 Ataques perigosos: <b>${dadosFixos.ataquesIniciais}</b>\n` +
      `🚩 Escanteios Iniciais: <b>${dadosFixos.escanteiosIniciais}</b>`
    );

    // Adiciona eventos (gols e escanteios)
    if (eventos.length > 0) {
      message += '\n\n';
      for (const evento of eventos) {
        if (evento.tipo === '⚽') {
          message += `⚽ <b>${evento.minuto}</b> ${evento.placar} ✅\n`;
        } else if (evento.tipo === '🚩') {
          message += `🚩 <b>${evento.minuto}</b>  ✅\n`;
        }
      }
    }

    return message;
  }
}
