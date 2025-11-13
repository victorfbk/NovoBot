import { Match, TrackedMatch, MatchEvent } from '../types/match.interface';
export declare class MatchTrackerService {
    private readonly logger;
    private readonly seenMatches;
    generateMatchKey(match: Match): string;
    isTracked(matchKey: string): boolean;
    addMatch(match: Match, messageId: number): void;
    getMatch(matchKey: string): TrackedMatch | undefined;
    detectNewEvents(matchKey: string, currentMatch: Match): MatchEvent[];
    updateMatch(matchKey: string, currentMatch: Match, newEvents: MatchEvent[]): void;
    removeFinishedMatches(currentMatchKeys: Set<string>): void;
    getStats(): {
        totalTracked: number;
        matches: string[];
    };
}
