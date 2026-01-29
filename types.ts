export type Sender = 'user' | 'bot';

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: number;
  type?: 'text' | 'image' | 'video_embed' | 'error';
  metadata?: any;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  isCustomNamed: boolean;
  updatedAt: number;
}

export type MusicGenre = 
  | 'White Noise' 
  | 'Classical' 
  | 'Lofi Hip Hop' 
  | 'Rap' 
  | 'Indie' 
  | 'Rock' 
  | 'Alternative Rock' 
  | 'Pop';

export interface AudioState {
  isPlaying: boolean;
  currentGenre: MusicGenre | null;
  trackName: string;
}