import { Question, Difficulty, AnswerEntry, CandidateProfile } from '@/types';
import { v4 as uuid } from 'uuid';

const difficultyToTime: Record<Difficulty, number> = { easy: 20, medium: 60, hard: 120 };

export function generateQuestions(profile: CandidateProfile): Question[] {
	const topics = ['experience', 'skills', 'projects', 'culture', 'problemsolving', 'communication'];
	const texts = [
		`Tell us about a project that best showcases your strengths.`,
		`Which skill from your resume are you most confident in and why?`,
		`Describe a challenging bug you fixed and your approach.`,
		`How do you handle feedback or disagreements on a team?`,
		`Walk through how you would design a small feature end-to-end.`,
		`What is a recent concept you learned and how did you apply it?`
	];
	const difficulties: Difficulty[] = ['easy', 'easy', 'medium', 'medium', 'hard', 'hard'];
	return texts.map((text, idx) => ({
		id: uuid(),
		text,
		difficulty: difficulties[idx],
		timeLimitSec: difficultyToTime[difficulties[idx]]
	}));
}

function analyzeAnswer(answer: string, question: Question): { score: number; feedback: string } {
	const text = answer.trim().toLowerCase();
	let score = 0;
	let feedback = '';

	// Length analysis
	if (text.length < 20) {
		score += 2;
		feedback += 'Answer was too brief. ';
	} else if (text.length < 50) {
		score += 4;
		feedback += 'Answer was somewhat brief. ';
	} else if (text.length < 100) {
		score += 6;
		feedback += 'Good length. ';
	} else {
		score += 8;
		feedback += 'Comprehensive answer. ';
	}

	// Quality indicators
	const qualityWords = ['because', 'example', 'specifically', 'approach', 'solution', 'challenge', 'learned', 'experience'];
	const qualityCount = qualityWords.filter(word => text.includes(word)).length;
	score += Math.min(qualityCount * 2, 6);
	if (qualityCount > 2) feedback += 'Shows good reasoning. ';

	// Technical depth (for technical questions)
	if (question.text.includes('project') || question.text.includes('bug') || question.text.includes('design')) {
		const techWords = ['code', 'algorithm', 'database', 'api', 'framework', 'testing', 'debug', 'optimize'];
		const techCount = techWords.filter(word => text.includes(word)).length;
		score += Math.min(techCount, 4);
		if (techCount > 1) feedback += 'Demonstrates technical knowledge. ';
	}

	// Communication skills
	if (text.includes('team') || text.includes('collaborate') || text.includes('communicate')) {
		score += 2;
		feedback += 'Shows teamwork awareness. ';
	}

	// Problem-solving approach
	if (text.includes('step') || text.includes('process') || text.includes('method')) {
		score += 2;
		feedback += 'Shows structured thinking. ';
	}

	return { score: Math.min(score, 10), feedback: feedback.trim() };
}

export function scoreAnswers(answers: AnswerEntry[], questions: Question[]): { score: number; summary: string } {
	if (answers.length === 0) return { score: 0, summary: 'No answers provided.' };

	let totalScore = 0;
	let detailedFeedback: string[] = [];
	let strengths: string[] = [];
	let improvements: string[] = [];

	answers.forEach((answer, index) => {
		const question = questions.find(q => q.id === answer.questionId);
		if (!question) return;

		const { score, feedback } = analyzeAnswer(answer.answer, question);
		totalScore += score;

		// Track strengths and improvements
		if (score >= 8) {
			strengths.push(`Strong answer to question ${index + 1}`);
		} else if (score <= 4) {
			improvements.push(`Question ${index + 1} could be more detailed`);
		}

		if (feedback) {
			detailedFeedback.push(`Q${index + 1}: ${feedback}`);
		}

		// Penalty for auto-submission
		if (answer.autoSubmitted) {
			totalScore -= 1;
		}
	});

	const maxScore = questions.length * 10;
	const percentage = Math.round((totalScore / maxScore) * 100);
	const finalScore = Math.max(0, Math.min(100, percentage));

	// Generate comprehensive summary
	let summary = `Overall Score: ${finalScore}%\n\n`;
	
	if (strengths.length > 0) {
		summary += `Strengths:\n• ${strengths.join('\n• ')}\n\n`;
	}
	
	if (improvements.length > 0) {
		summary += `Areas for Improvement:\n• ${improvements.join('\n• ')}\n\n`;
	}

	// Overall assessment
	if (finalScore >= 85) {
		summary += 'Excellent candidate with strong technical and communication skills. Highly recommended.';
	} else if (finalScore >= 70) {
		summary += 'Good candidate with solid fundamentals. Would benefit from more detailed examples.';
	} else if (finalScore >= 55) {
		summary += 'Average candidate. Shows potential but needs development in communication and technical depth.';
	} else {
		summary += 'Candidate needs significant improvement in communication skills and technical knowledge.';
	}

	if (detailedFeedback.length > 0) {
		summary += `\n\nDetailed Feedback:\n${detailedFeedback.join('\n')}`;
	}

	return { score: finalScore, summary };
}
