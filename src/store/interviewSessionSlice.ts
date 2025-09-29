import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AnswerEntry, CandidateProfile, InterviewSessionState, Question } from '@/types';
import { generateQuestions, scoreAnswers } from '@/utils/ai';

const initialState: InterviewSessionState = {
	profile: null,
	missingFields: [],
	questions: [],
	currentIndex: 0,
	answers: {},
	status: 'idle',
	remainingSec: 0
};

const sessionSlice = createSlice({
	name: 'session',
	initialState,
	reducers: {
		setProfile(state, action: PayloadAction<CandidateProfile>) {
			state.profile = action.payload;
		},
		setMissingFields(state, action: PayloadAction<Array<'name' | 'email' | 'phone'>>) {
			state.missingFields = action.payload;
			if (action.payload.length > 0) state.status = 'collecting_profile';
		},
		startInterview(state) {
			if (!state.profile) return;
			state.questions = generateQuestions(state.profile);
			state.currentIndex = 0;
			state.answers = {};
			state.status = 'in_progress';
			state.startedAt = Date.now();
			state.remainingSec = state.questions[0]?.timeLimitSec || 0;
		},
		setRemaining(state, action: PayloadAction<number>) {
			state.remainingSec = action.payload;
		},
		tick(state) {
			if (state.status === 'in_progress' && state.remainingSec > 0) {
				state.remainingSec -= 1;
			}
		},
		nextQuestion(state) {
			if (state.currentIndex < state.questions.length - 1) {
				state.currentIndex += 1;
				state.remainingSec = state.questions[state.currentIndex].timeLimitSec;
			} else {
				// finish
				const answersArr: AnswerEntry[] = Object.values(state.answers);
				const { score, summary } = scoreAnswers(answersArr, state.questions);
				state.score = score;
				state.summary = summary;
				state.status = 'completed';
			}
		},
		submitAnswer(state, action: PayloadAction<{ answer: string; auto?: boolean }>) {
			const q = state.questions[state.currentIndex];
			if (!q) return;
			state.answers[q.id] = {
				questionId: q.id,
				answer: action.payload.answer,
				submittedAt: Date.now(),
				autoSubmitted: !!action.payload.auto,
				timeTakenSec: q.timeLimitSec - state.remainingSec
			};
		},
		resetInterview() {
			return { ...initialState };
		}
	}
});

export const { setProfile, setMissingFields, startInterview, setRemaining, tick, nextQuestion, submitAnswer, resetInterview } = sessionSlice.actions;
export default sessionSlice.reducer;
