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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var TelegramService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelegramService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
let TelegramService = TelegramService_1 = class TelegramService {
    logger = new common_1.Logger(TelegramService_1.name);
    botToken;
    chatId;
    apiUrl;
    constructor() {
        this.botToken = process.env.BOT_TOKEN || '';
        this.chatId = process.env.CHAT_ID || '';
        if (!this.botToken || !this.chatId) {
            this.logger.warn('⚠️ Credenciais do Telegram não configuradas. Configure BOT_TOKEN e CHAT_ID.');
        }
        else {
            this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
            this.logger.log('✅ Credenciais do Telegram carregadas com sucesso');
        }
    }
    async sendMessage(text) {
        try {
            const response = await axios_1.default.post(`${this.apiUrl}/sendMessage`, {
                chat_id: this.chatId,
                text,
                parse_mode: 'HTML',
            });
            const messageId = response.data?.result?.message_id;
            this.logger.log(`📩 Mensagem enviada com sucesso! ID: ${messageId}`);
            return messageId;
        }
        catch (error) {
            this.logger.error(`❌ Erro ao enviar mensagem: ${error.message}`);
            if (error.response) {
                this.logger.error(`Resposta da API: ${JSON.stringify(error.response.data)}`);
            }
            return null;
        }
    }
    async editMessage(messageId, text) {
        try {
            await axios_1.default.post(`${this.apiUrl}/editMessageText`, {
                chat_id: this.chatId,
                message_id: messageId,
                text,
                parse_mode: 'HTML',
            });
            this.logger.log(`✏️ Mensagem ${messageId} editada com sucesso!`);
            return true;
        }
        catch (error) {
            this.logger.error(`❌ Erro ao editar mensagem ${messageId}: ${error.message}`);
            return false;
        }
    }
    async notifyError(errorMessage) {
        const text = `🚨 <b>ERRO NO BOT</b>\n\n${errorMessage}\n\n⏰ ${new Date().toLocaleString('pt-BR')}`;
        await this.sendMessage(text);
    }
    async testConnection() {
        try {
            const response = await axios_1.default.get(`${this.apiUrl}/getMe`);
            this.logger.log(`✅ Conexão com Telegram OK! Bot: ${response.data?.result?.username}`);
            return true;
        }
        catch (error) {
            this.logger.error(`❌ Erro ao testar conexão: ${error.message}`);
            return false;
        }
    }
};
exports.TelegramService = TelegramService;
exports.TelegramService = TelegramService = TelegramService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], TelegramService);
//# sourceMappingURL=telegram.service.js.map