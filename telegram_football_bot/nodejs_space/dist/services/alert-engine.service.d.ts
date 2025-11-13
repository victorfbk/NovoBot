import { Match } from '../types/match.interface';
export declare class AlertEngineService {
    private readonly logger;
    private readonly MIN_MINUTE;
    private readonly MAX_MINUTE;
    private readonly MIN_ATTACK_RATE;
    calculateAttackRate(attacks: number, minute: number): number;
    shouldAlert(match: Match): boolean;
    formatInitialMessage(match: Match): string;
    formatUpdatedMessage(dadosFixos: any, match: Match, eventos: Array<{
        tipo: string;
        minuto: number;
        placar: string;
    }>): string;
}
