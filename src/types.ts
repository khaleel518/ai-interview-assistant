export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Question {
	id: string;
	text: string;
	difficulty: Difficulty;
	timeLimitSec: number;
}

export interface AnswerEntry {
	questionId: string;
	answer: string;
	submittedAt: number;
	autoSubmitted: boolean;
	timeTakenSec: number;
}

export interface CandidateProfile {
	name: string;
	email: string;
	phone: string;
	resumeFileName?: string;
	resumeText?: string;
}

export interface InterviewSessionState {
	profile: CandidateProfile | null;
	missingFields: Array<'name' | 'email' | 'phone'>;
	questions: Question[];
	currentIndex: number; // 0..5
	answers: Record<string, AnswerEntry>;
	startedAt?: number;
	status: 'idle' | 'collecting_profile' | 'in_progress' | 'completed';
	remainingSec: number; // for current question
	score?: number;
	summary?: string;
}

export interface CandidateRecord {
	id: string;
	profile: CandidateProfile;
	score: number;
	summary: string;
	createdAt: number;
	answers: AnswerEntry[];
	questions: Question[];
}
