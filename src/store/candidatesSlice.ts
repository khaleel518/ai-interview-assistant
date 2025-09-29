import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CandidateRecord } from '@/types';

interface CandidatesState {
	list: CandidateRecord[];
}

const initialState: CandidatesState = { list: [] };

const candidatesSlice = createSlice({
	name: 'candidates',
	initialState,
	reducers: {
		addCandidate(state, action: PayloadAction<CandidateRecord>) {
			state.list.unshift(action.payload);
		}
	}
});

export const { addCandidate } = candidatesSlice.actions;
export default candidatesSlice.reducer;
