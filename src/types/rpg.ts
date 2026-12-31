import type { PersonaId } from './domain';

export type AvatarId = 'dev_cyan' | 'dev_amber' | 'dev_violet' | 'dev_emerald';

export type MoodId = 'neutral' | 'happy' | 'alert' | 'thinking';

export type StationId =
  | 'player_pc'
  | 'server_terminal'
  | 'coffee_machine'
  | 'sprint_board'
  | 'door_security'
  | 'door_system_design';

export interface DialogueChoice {
  id: string;
  label: string;
  trustDelta: number;
  responseSpeaker: PersonaId;
  responseMood: MoodId;
  responseText: string;
}

export interface DialogueLine {
  speaker: PersonaId | 'narrator' | 'player';
  mood: MoodId;
  text: string;
  choiceKey?: string;
  choices?: DialogueChoice[];
}

export interface MissionStoryConfig {
  ticketId: string;
  giver: PersonaId;
  station: 'player_pc' | 'server_terminal';
  introLines: DialogueLine[];
  acceptedReminder: string;
  outroLines: DialogueLine[];
  objectiveBeforeAccept: string;
  objectiveAfterAccept: string;
}

export interface ChapterConfig {
  number: 0 | 1 | 2 | 3 | 4;
  codeName: string;
  title: string;
  subtitle: string;
  themeMode: 'day' | 'dusk' | 'night';
  openingLines: DialogueLine[];
}

export interface RpgProgressState {
  started: boolean;
  playerName: string;
  avatarId: AvatarId;
  squadTrust: number;
  acceptedTicketIds: string[];
  seenChapterIntros: number[];
  seenMissionOutros: string[];
  choicesMade: Record<string, string>;
  muted: boolean;
}
