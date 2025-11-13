export declare class TelegramService {
    private readonly logger;
    private readonly botToken;
    private readonly chatId;
    private readonly apiUrl;
    constructor();
    sendMessage(text: string): Promise<number | null>;
    editMessage(messageId: number, text: string): Promise<boolean>;
    notifyError(errorMessage: string): Promise<void>;
    testConnection(): Promise<boolean>;
}
