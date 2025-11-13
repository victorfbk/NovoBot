
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import puppeteer, { Browser, Page } from 'puppeteer';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { Match } from '../types/match.interface';

// Adiciona plugin stealth para evitar detecção
const puppeteerExtra = require('puppeteer-extra');
puppeteerExtra.use(StealthPlugin());

@Injectable()
export class ScraperService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ScraperService.name);
  private browser: Browser | null = null;
  private page: Page | null = null;
  private cycleCount = 0;
  private consecutiveErrors = 0;
  private readonly MAX_CYCLES_BEFORE_RESTART = 50;
  private readonly MAX_CONSECUTIVE_ERRORS = 3;

  async onModuleInit() {
    await this.initBrowser();
  }

  async onModuleDestroy() {
    await this.closeBrowser();
  }

  /**
   * Encontra o executável do Chrome/Chromium disponível no sistema
   */
  private findChromeExecutable(): string {
    const { execSync } = require('child_process');
    const paths = [
      '/usr/local/bin/chromium-browser',
      '/usr/local/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/chromium',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/google-chrome',
    ];

    // Tenta encontrar Chrome no PATH
    try {
      const whichResult = execSync('which chromium-browser || which chromium || which google-chrome-stable || which google-chrome', 
        { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
      const foundPath = whichResult.trim();
      if (foundPath) {
        this.logger.log(`✅ Chrome encontrado: ${foundPath}`);
        return foundPath;
      }
    } catch (e) {
      // Continua para verificação manual
    }

    // Verifica cada caminho manualmente
    const fs = require('fs');
    for (const path of paths) {
      try {
        if (fs.existsSync(path)) {
          this.logger.log(`✅ Chrome encontrado: ${path}`);
          return path;
        }
      } catch (e) {
        // Continua
      }
    }

    // Fallback padrão
    this.logger.warn('⚠️ Chrome não encontrado, usando caminho padrão');
    return '/usr/bin/chromium-browser';
  }

  /**
   * Inicializa o navegador Puppeteer com configurações otimizadas
   */
  async initBrowser(): Promise<void> {
    try {
      this.logger.log('🌐 Inicializando navegador Puppeteer...');

      // Detecta automaticamente o executável do Chrome
      const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || 
        this.findChromeExecutable();

      this.browser = await puppeteerExtra.launch({
        headless: 'new',
        executablePath,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=IsolateOrigins,site-per-process',
        ],
        timeout: 120000, // 2 minutos para boot em ambientes lentos
      });

      if (!this.browser) {
        throw new Error('Falha ao inicializar o navegador');
      }

      this.page = await this.browser.newPage();
      
      // Bloquear recursos desnecessários para economizar recursos
      await this.page.setRequestInterception(true);
      this.page.on('request', (request) => {
        const resourceType = request.resourceType();
        if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
          request.abort();
        } else {
          request.continue();
        }
      });

      // User agent realista
      await this.page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      );

      this.logger.log('✅ Navegador inicializado com sucesso!');
      this.consecutiveErrors = 0;
    } catch (error) {
      this.logger.error(`❌ Erro ao inicializar navegador: ${error.message}`);
      throw error;
    }
  }

  /**
   * Fecha o navegador e libera recursos
   */
  async closeBrowser(): Promise<void> {
    try {
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
        this.page = null;
        this.logger.log('🔒 Navegador fechado');
      }
    } catch (error) {
      this.logger.error(`❌ Erro ao fechar navegador: ${error.message}`);
    }
  }

  /**
   * Reinicia o navegador (usado após muitos ciclos ou erros)
   */
  async restartBrowser(): Promise<void> {
    this.logger.warn('🔄 Reiniciando navegador...');
    await this.closeBrowser();
    await new Promise(resolve => setTimeout(resolve, 2000)); // Aguarda 2s
    await this.initBrowser();
    this.cycleCount = 0;
  }

  /**
   * Navega para a página com retry automático
   */
  private async navigateWithRetry(url: string, maxRetries = 3): Promise<boolean> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        this.logger.log(`🌐 Navegando para ${url} (tentativa ${attempt}/${maxRetries})...`);
        
        if (!this.page) {
          throw new Error('Página não inicializada');
        }

        await this.page.goto(url, {
          waitUntil: 'networkidle2',
          timeout: 60000,
        });

        this.logger.log('✅ Página carregada com sucesso!');
        return true;
      } catch (error) {
        this.logger.warn(`⚠️ Tentativa ${attempt} falhou: ${error.message}`);
        
        if (error.message.includes('frame was detached')) {
          this.logger.error('🔴 Frame desconectado - reiniciando navegador...');
          await this.restartBrowser();
          return false;
        }

        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
    }

    return false;
  }

  /**
   * Aguarda um seletor aparecer na página
   */
  private async waitForSelector(selector: string, timeout = 30000): Promise<boolean> {
    const startTime = Date.now();
    
    if (!this.page) {
      this.logger.error('❌ Página não inicializada');
      return false;
    }

    while (Date.now() - startTime < timeout) {
      try {
        const element = await this.page.$(selector);
        if (element) {
          this.logger.log(`✅ Seletor encontrado: ${selector}`);
          return true;
        }
      } catch (error) {
        // Continua tentando
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    this.logger.error(`❌ Timeout aguardando seletor: ${selector}`);
    return false;
  }

  /**
   * Limpa cache do navegador para evitar bloqueios
   */
  private async clearCache(): Promise<void> {
    try {
      if (!this.page) {
        return;
      }

      await this.page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });

      const client = await this.page.target().createCDPSession();
      await client.send('Network.clearBrowserCookies');
      await client.send('Network.clearBrowserCache');
      
      this.logger.debug('🧹 Cache limpo');
    } catch (error) {
      this.logger.warn(`⚠️ Erro ao limpar cache: ${error.message}`);
    }
  }

  /**
   * Faz scraping das partidas ao vivo
   */
  async scrapeMatches(): Promise<Match[]> {
    try {
      this.cycleCount++;
      this.logger.log(`\n🔄 Ciclo ${this.cycleCount} iniciado`);

      // Reinicia navegador a cada 50 ciclos para evitar vazamento de memória
      if (this.cycleCount >= this.MAX_CYCLES_BEFORE_RESTART) {
        this.logger.log('♻️ Limite de ciclos atingido - reiniciando navegador...');
        await this.restartBrowser();
      }

      if (!this.browser || !this.page) {
        await this.initBrowser();
      }

      // Navega para a página
      const navigated = await this.navigateWithRetry('https://www.totalcorner.com/match/today');
      if (!navigated) {
        throw new Error('Falha ao navegar para a página');
      }

      // Aguarda tabela de partidas
      const tableFound = await this.waitForSelector('tbody.tbody_match > tr');
      if (!tableFound) {
        throw new Error('Tabela de partidas não encontrada');
      }

      if (!this.page) {
        throw new Error('Página não inicializada');
      }

      // Extrai dados das partidas
      const matches = await this.page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('tbody.tbody_match > tr'));
        const results: Match[] = [];

        for (const row of rows) {
          try {
            // Extrai minuto
            const minuteEl = row.querySelector('.match_status_minutes');
            const minuteText = minuteEl?.textContent?.trim();
            const minute = minuteText && minuteText !== '' ? parseInt(minuteText, 10) : null;

            // Apenas partidas ao vivo
            if (minute === null) continue;

            // Extrai times
            const homeTeam = row.querySelector('.match_home a > span')?.textContent?.trim() || '';
            const awayTeam = row.querySelector('.match_away a > span')?.textContent?.trim() || '';

            // Extrai placar
            const goalText = row.querySelector('.match_goal')?.textContent?.trim() || '0 - 0';
            const [scoreHome, scoreAway] = goalText.split('-').map(s => parseInt(s.trim(), 10));

            // Extrai ataques perigosos
            const attacksText = row.querySelector('.match_dangerous_attacks_div')?.textContent?.trim() || '0 - 0';
            const [attackHome, attackAway] = attacksText.split('-').map(s => parseInt(s.trim(), 10));

            // Extrai escanteios
            const cornersText = row.querySelector('.span_match_corner')?.textContent?.trim() || '0 - 0';
            const [cornerHome, cornerAway] = cornersText.split('-').map(s => parseInt(s.trim(), 10));

            // Extrai liga
            const league = row.querySelector('.td_league a')?.textContent?.trim() || 'Desconhecida';

            results.push({
              homeTeam,
              awayTeam,
              scoreHomeTeam: scoreHome || 0,
              scoreAwayTeam: scoreAway || 0,
              minute,
              attackHome: attackHome || 0,
              attackAway: attackAway || 0,
              cornerHome: cornerHome || 0,
              cornerAway: cornerAway || 0,
              league,
            });
          } catch (err) {
            // Ignora linhas com erro
            console.error('Erro ao processar linha:', err);
          }
        }

        return results;
      });

      this.logger.log(`⚙️ Analisando ${matches.length} partida(s) ao vivo...`);

      // Limpa cache após cada scraping
      await this.clearCache();

      // Reset contador de erros em caso de sucesso
      this.consecutiveErrors = 0;

      return matches;

    } catch (error) {
      this.consecutiveErrors++;
      this.logger.error(`❌ Erro no scraping (erro ${this.consecutiveErrors}/${this.MAX_CONSECUTIVE_ERRORS}): ${error.message}`);

      // Reinicia navegador após muitos erros consecutivos
      if (this.consecutiveErrors >= this.MAX_CONSECUTIVE_ERRORS) {
        this.logger.error('🚨 Muitos erros consecutivos - reiniciando navegador...');
        await this.restartBrowser();
        this.consecutiveErrors = 0;
      }

      return [];
    }
  }

  /**
   * Retorna estatísticas do scraper
   */
  getStats() {
    return {
      cycleCount: this.cycleCount,
      consecutiveErrors: this.consecutiveErrors,
      browserActive: this.browser !== null,
    };
  }
}
