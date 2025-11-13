
/**
 * Interface para representar uma partida de futebol
 */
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

/**
 * Interface para dados rastreados de uma partida
 */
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

/**
 * Interface para eventos de uma partida (gols, escanteios)
 */
export interface MatchEvent {
  tipo: '⚽' | '🚩';
  minuto: number;
  placar: string;
}
