export interface Match {
    homeTeam: string;
    awayTeam: string;
    scoreHomeTeam: number;
    scoreAwayTeam: number;
    minute: number | null;
    attackHome: number;
    attackAway: number;
    cornerHome: number;
    cornerAway: number;
    league: string;
}
export interface TrackedMatch extends Match {
    messageId: number;
    eventos: MatchEvent[];
    dadosFixos: {
        placarInicial: string;
        minuto: number;
        ataquesIniciais: string;
        escanteiosIniciais: string;
    };
}
export interface MatchEvent {
    tipo: '⚽' | '🚩';
    minuto: number;
    placar: string;
}
