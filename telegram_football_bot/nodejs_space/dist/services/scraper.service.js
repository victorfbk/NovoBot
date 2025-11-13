"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var ScraperService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScraperService = void 0;
const common_1 = require("@nestjs/common");
const puppeteer_extra_plugin_stealth_1 = __importDefault(require("puppeteer-extra-plugin-stealth"));
const puppeteerExtra = require('puppeteer-extra');
puppeteerExtra.use((0, puppeteer_extra_plugin_stealth_1.default)());
let ScraperService = ScraperService_1 = class ScraperService {
    logger = new common_1.Logger(ScraperService_1.name);
    browser = null;
    page = null;
    cycleCount = 0;
    consecutiveErrors = 0;
    MAX_CYCLES_BEFORE_RESTART = 50;
    MAX_CONSECUTIVE_ERRORS = 3;
    async onModuleInit() {
        await this.initBrowser();
    }
    async onModuleDestroy() {
        await this.closeBrowser();
    }
    findChromeExecutable() {
        const { execSync } = require('child_process');
        const paths = [
            '/usr/local/bin/chromium-browser',
            '/usr/local/bin/chromium',
            '/usr/bin/chromium-browser',
            '/usr/bin/chromium',
            '/usr/bin/google-chrome-stable',
            '/usr/bin/google-chrome',
        ];
        try {
            const whichResult = execSync('which chromium-browser || which chromium || which google-chrome-stable || which google-chrome', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
            const foundPath = whichResult.trim();
            if (foundPath) {
                this.logger.log(`✅ Chrome encontrado: ${foundPath}`);
                return foundPath;
            }
        }
        catch (e) {
        }
        const fs = require('fs');
        for (const path of paths) {
            try {
                if (fs.existsSync(path)) {
                    this.logger.log(`✅ Chrome encontrado: ${path}`);
                    return path;
                }
            }
            catch (e) {
            }
        }
        this.logger.warn('⚠️ Chrome não encontrado, usando caminho padrão');
        return '/usr/bin/chromium-browser';
    }
    async initBrowser() {
        try {
            this.logger.log('🌐 Inicializando navegador Puppeteer...');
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
                timeout: 120000,
            });
            if (!this.browser) {
                throw new Error('Falha ao inicializar o navegador');
            }
            this.page = await this.browser.newPage();
            await this.page.setRequestInterception(true);
            this.page.on('request', (request) => {
                const resourceType = request.resourceType();
                if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
                    request.abort();
                }
                else {
                    request.continue();
                }
            });
            await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
            this.logger.log('✅ Navegador inicializado com sucesso!');
            this.consecutiveErrors = 0;
        }
        catch (error) {
            this.logger.error(`❌ Erro ao inicializar navegador: ${error.message}`);
            throw error;
        }
    }
    async closeBrowser() {
        try {
            if (this.browser) {
                await this.browser.close();
                this.browser = null;
                this.page = null;
                this.logger.log('🔒 Navegador fechado');
            }
        }
        catch (error) {
            this.logger.error(`❌ Erro ao fechar navegador: ${error.message}`);
        }
    }
    async restartBrowser() {
        this.logger.warn('🔄 Reiniciando navegador...');
        await this.closeBrowser();
        await new Promise(resolve => setTimeout(resolve, 2000));
        await this.initBrowser();
        this.cycleCount = 0;
    }
    async navigateWithRetry(url, maxRetries = 3) {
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
            }
            catch (error) {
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
    async waitForSelector(selector, timeout = 30000) {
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
            }
            catch (error) {
            }
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        this.logger.error(`❌ Timeout aguardando seletor: ${selector}`);
        return false;
    }
    async clearCache() {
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
        }
        catch (error) {
            this.logger.warn(`⚠️ Erro ao limpar cache: ${error.message}`);
        }
    }
    async scrapeMatches() {
        try {
            this.cycleCount++;
            this.logger.log(`\n🔄 Ciclo ${this.cycleCount} iniciado`);
            if (this.cycleCount >= this.MAX_CYCLES_BEFORE_RESTART) {
                this.logger.log('♻️ Limite de ciclos atingido - reiniciando navegador...');
                await this.restartBrowser();
            }
            if (!this.browser || !this.page) {
                await this.initBrowser();
            }
            const navigated = await this.navigateWithRetry('https://www.totalcorner.com/match/today');
            if (!navigated) {
                throw new Error('Falha ao navegar para a página');
            }
            const tableFound = await this.waitForSelector('tbody.tbody_match > tr');
            if (!tableFound) {
                throw new Error('Tabela de partidas não encontrada');
            }
            if (!this.page) {
                throw new Error('Página não inicializada');
            }
            const matches = await this.page.evaluate(() => {
                const rows = Array.from(document.querySelectorAll('tbody.tbody_match > tr'));
                const results = [];
                for (const row of rows) {
                    try {
                        const minuteEl = row.querySelector('.match_status_minutes');
                        const minuteText = minuteEl?.textContent?.trim();
                        const minute = minuteText && minuteText !== '' ? parseInt(minuteText, 10) : null;
                        if (minute === null)
                            continue;
                        const homeTeam = row.querySelector('.match_home a > span')?.textContent?.trim() || '';
                        const awayTeam = row.querySelector('.match_away a > span')?.textContent?.trim() || '';
                        const goalText = row.querySelector('.match_goal')?.textContent?.trim() || '0 - 0';
                        const [scoreHome, scoreAway] = goalText.split('-').map(s => parseInt(s.trim(), 10));
                        const attacksText = row.querySelector('.match_dangerous_attacks_div')?.textContent?.trim() || '0 - 0';
                        const [attackHome, attackAway] = attacksText.split('-').map(s => parseInt(s.trim(), 10));
                        const cornersText = row.querySelector('.span_match_corner')?.textContent?.trim() || '0 - 0';
                        const [cornerHome, cornerAway] = cornersText.split('-').map(s => parseInt(s.trim(), 10));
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
                    }
                    catch (err) {
                        console.error('Erro ao processar linha:', err);
                    }
                }
                return results;
            });
            this.logger.log(`⚙️ Analisando ${matches.length} partida(s) ao vivo...`);
            await this.clearCache();
            this.consecutiveErrors = 0;
            return matches;
        }
        catch (error) {
            this.consecutiveErrors++;
            this.logger.error(`❌ Erro no scraping (erro ${this.consecutiveErrors}/${this.MAX_CONSECUTIVE_ERRORS}): ${error.message}`);
            if (this.consecutiveErrors >= this.MAX_CONSECUTIVE_ERRORS) {
                this.logger.error('🚨 Muitos erros consecutivos - reiniciando navegador...');
                await this.restartBrowser();
                this.consecutiveErrors = 0;
            }
            return [];
        }
    }
    getStats() {
        return {
            cycleCount: this.cycleCount,
            consecutiveErrors: this.consecutiveErrors,
            browserActive: this.browser !== null,
        };
    }
};
exports.ScraperService = ScraperService;
exports.ScraperService = ScraperService = ScraperService_1 = __decorate([
    (0, common_1.Injectable)()
], ScraperService);
//# sourceMappingURL=scraper.service.js.map