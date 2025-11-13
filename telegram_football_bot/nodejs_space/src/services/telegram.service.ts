
import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly botToken: string;
  private readonly chatId: string;
  private readonly apiUrl: string;

  constructor() {
    // Carrega credenciais das variáveis de ambiente
    this.botToken = process.env.BOT_TOKEN || '';
    this.chatId = process.env.CHAT_ID || '';

    if (!this.botToken || !this.chatId) {
      this.logger.warn('⚠️ Credenciais do Telegram não configuradas. Configure BOT_TOKEN e CHAT_ID.');
    } else {
      this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
      this.logger.log('✅ Credenciais do Telegram carregadas com sucesso');
    }
  }

  /**
   * Envia uma mensagem para o Telegram e retorna o ID da mensagem
   */
  async sendMessage(text: string): Promise<number | null> {
    try {
      const response = await axios.post(`${this.apiUrl}/sendMessage`, {
        chat_id: this.chatId,
        text,
        parse_mode: 'HTML',
      });

      const messageId = response.data?.result?.message_id;
      this.logger.log(`📩 Mensagem enviada com sucesso! ID: ${messageId}`);
      return messageId;
    } catch (error) {
      this.logger.error(`❌ Erro ao enviar mensagem: ${error.message}`);
      if (error.response) {
        this.logger.error(`Resposta da API: ${JSON.stringify(error.response.data)}`);
      }
      return null;
    }
  }

  /**
   * Edita uma mensagem existente no Telegram
   */
  async editMessage(messageId: number, text: string): Promise<boolean> {
    try {
      await axios.post(`${this.apiUrl}/editMessageText`, {
        chat_id: this.chatId,
        message_id: messageId,
        text,
        parse_mode: 'HTML',
      });

      this.logger.log(`✏️ Mensagem ${messageId} editada com sucesso!`);
      return true;
    } catch (error) {
      this.logger.error(`❌ Erro ao editar mensagem ${messageId}: ${error.message}`);
      return false;
    }
  }

  /**
   * Envia notificação de erro crítico
   */
  async notifyError(errorMessage: string): Promise<void> {
    const text = `🚨 <b>ERRO NO BOT</b>\n\n${errorMessage}\n\n⏰ ${new Date().toLocaleString('pt-BR')}`;
    await this.sendMessage(text);
  }

  /**
   * Testa a conexão com o Telegram
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.apiUrl}/getMe`);
      this.logger.log(`✅ Conexão com Telegram OK! Bot: ${response.data?.result?.username}`);
      return true;
    } catch (error) {
      this.logger.error(`❌ Erro ao testar conexão: ${error.message}`);
      return false;
    }
  }
}
