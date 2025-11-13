
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ScraperService } from './scraper.service';
import { TelegramService } from './telegram.service';
import { AlertEngineService } from './alert-engine.service';
import { MatchTrackerService } from './match-tracker.service';

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);
  private isRunning = false;
  private lastRun: Date | null = null;
  private totalAlertsSet = 0;

  constructor(
    private readonly scraperService: ScraperService,
    private readonly telegramService: TelegramService,
    private readonly alertEngine: AlertEngineService,
    private readonly matchTracker: MatchTrackerService,
  ) {}

  /**
   * Executa o monitoramento a cada 60 segundos
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleCron() {
    if (this.isRunning) {
      this.logger.warn('⏳ Ciclo anterior ainda em execução - pulando...');
      return;
    }

    this.isRunning = true;
    this.lastRun = new Date();

    try {
      await this.monitorMatches();
    } catch (error) {
      this.logger.error(`❌ Erro no ciclo de monitoramento: ${error.message}`);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Lógica principal de monitoramento
   */
  private async monitorMatches(): Promise<void> {
    this.logger.log('════════════════════════════════════════════════');
    this.logger.log(`⚡ Iniciando novo ciclo de monitoramento`);
    this.logger.log(`🕐 ${new Date().toLocaleString('pt-BR')}`);
    this.logger.log('════════════════════════════════════════════════');

    // 1. Fazer scraping das partidas
    const matches = await this.scraperService.scrapeMatches();

    if (matches.length === 0) {
      this.logger.warn('⚠️ Nenhuma partida ao vivo encontrada');
      return;
    }

    // 2. Criar set com chaves de partidas atuais
    const currentMatchKeys = new Set<string>();
    for (const match of matches) {
      currentMatchKeys.add(this.matchTracker.generateMatchKey(match));
    }

    // 3. Processar cada partida
    for (const match of matches) {
      const matchKey = this.matchTracker.generateMatchKey(match);

      // Partida já está sendo rastreada?
      if (this.matchTracker.isTracked(matchKey)) {
        await this.handleTrackedMatch(matchKey, match);
      } else {
        // Partida nova - verificar se atende critérios
        await this.handleNewMatch(match, matchKey);
      }
    }

    // 4. Remover partidas finalizadas
    this.matchTracker.removeFinishedMatches(currentMatchKeys);

    // 5. Log de estatísticas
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

  /**
   * Processa uma partida nova (não rastreada)
   */
  private async handleNewMatch(match: any, matchKey: string): Promise<void> {
    // Verifica se atende aos critérios de alerta
    if (!this.alertEngine.shouldAlert(match)) {
      return;
    }

    this.logger.log(`🚨 NOVA PARTIDA ATENDE CRITÉRIOS: ${matchKey}`);

    // Formata e envia mensagem inicial
    const message = this.alertEngine.formatInitialMessage(match);
    const messageId = await this.telegramService.sendMessage(message);

    if (messageId) {
      // Adiciona ao rastreamento
      this.matchTracker.addMatch(match, messageId);
      this.totalAlertsSet++;
      this.logger.log(`✅ Alerta enviado e partida adicionada ao rastreamento`);
    } else {
      this.logger.error(`❌ Falha ao enviar alerta para ${matchKey}`);
    }
  }

  /**
   * Processa uma partida já rastreada (atualiza eventos)
   */
  private async handleTrackedMatch(matchKey: string, currentMatch: any): Promise<void> {
    // Detecta novos eventos
    const newEvents = this.matchTracker.detectNewEvents(matchKey, currentMatch);

    if (newEvents.length === 0) {
      return; // Sem novidades
    }

    this.logger.log(`🔔 Novos eventos detectados em ${matchKey}`);

    // Atualiza partida com novos eventos
    this.matchTracker.updateMatch(matchKey, currentMatch, newEvents);

    // Obtém partida atualizada
    const trackedMatch = this.matchTracker.getMatch(matchKey);
    if (!trackedMatch) return;

    // Formata mensagem atualizada
    const updatedMessage = this.alertEngine.formatUpdatedMessage(
      trackedMatch.dadosFixos,
      currentMatch,
      trackedMatch.eventos,
    );

    // Edita mensagem no Telegram
    const success = await this.telegramService.editMessage(trackedMatch.messageId, updatedMessage);

    if (success) {
      this.logger.log(`✏️ Mensagem atualizada com sucesso para ${matchKey}`);
    } else {
      this.logger.error(`❌ Falha ao atualizar mensagem para ${matchKey}`);
    }
  }

  /**
   * Retorna o status atual do serviço
   */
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
}
