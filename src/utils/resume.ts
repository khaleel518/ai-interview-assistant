import * as pdfjs from 'pdfjs-dist';
// Vite-friendly worker reference
// @ts-ignore
import workerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';
import mammoth from 'mammoth';
import { z } from 'zod';
import { CandidateProfile } from '@/types';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

// @ts-ignore
(pdfjs as any).GlobalWorkerOptions.workerSrc = workerUrl;

export async function extractTextFromPdf(file: File): Promise<string> {
	const arrayBuffer = await file.arrayBuffer();
	// @ts-ignore
	const pdf = await (pdfjs as any).getDocument({ data: arrayBuffer }).promise;
	let text = '';
	for (let i = 1; i <= pdf.numPages; i++) {
		const page = await pdf.getPage(i);
		const content = await page.getTextContent();
		text += content.items.map((i: any) => ('str' in i ? i.str : '')).join(' ') + '\n';
	}
	return text;
}

export async function extractTextFromDocx(file: File): Promise<string> {
	const arrayBuffer = await file.arrayBuffer();
	const { value } = await mammoth.extractRawText({ arrayBuffer });
	return value || '';
}

const emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

// Helper function to check if a line is clearly not a name
function isNonNameLine(line: string): boolean {
	const lowerLine = line.toLowerCase();
	
	// Skip lines with common resume headers
	if (lowerLine.includes('resume') || 
		lowerLine.includes('curriculum') ||
		lowerLine.includes('vitae') ||
		lowerLine.includes('cv') ||
		lowerLine.includes('profile') ||
		lowerLine.includes('objective') ||
		lowerLine.includes('summary') ||
		lowerLine.includes('experience') ||
		lowerLine.includes('education') ||
		lowerLine.includes('skills') ||
		lowerLine.includes('contact') ||
		lowerLine.includes('personal') ||
		lowerLine.includes('professional')) {
		return true;
	}
	
	// Skip lines with contact information
	if (line.includes('@') || // email
		line.match(/\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/) || // phone number
		line.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || // email
		line.match(/\b\d{5}(-\d{4})?\b/) || // zip code
		line.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/i) || // dates
		line.match(/\b(19|20)\d{2}\b/)) { // years
		return true;
	}
	
	// Skip lines that are too long or too short
	if (line.length > 50 || line.length < 3) {
		return true;
	}
	
	// Skip lines with too many numbers or special characters
	const specialCharCount = (line.match(/[^A-Za-z\s.-]/g) || []).length;
	if (specialCharCount > line.length * 0.3) {
		return true;
	}
	
	return false;
}

// Helper function to validate name patterns
function isValidNamePattern(words: string[]): boolean {
	// Must have 2-4 words (first name, last name, middle name, suffix)
	if (words.length < 2 || words.length > 4) {
		return false;
	}
	
	// Each word should be mostly letters with optional hyphens, periods, or apostrophes
	const nameWordRegex = /^[A-Za-z]+([-'.][A-Za-z]+)*$/;
	
	// Check if all words match the name pattern
	const allWordsValid = words.every(word => {
		// Must be at least 2 characters
		if (word.length < 2) return false;
		
		// Must match name pattern
		if (!nameWordRegex.test(word)) return false;
		
		// First character should be uppercase (common in resumes)
		return word[0] === word[0].toUpperCase();
	});
	
	if (!allWordsValid) return false;
	
	// Additional validation: check for common name patterns
	const fullName = words.join(' ');
	
	// Reject if it looks like a title or company name
	const titlePatterns = [
		/\b(inc|llc|ltd|corp|company|university|college|school|hospital|clinic|center|institute)\b/i,
		/\b(manager|director|engineer|developer|analyst|consultant|specialist|coordinator|assistant|executive)\b/i,
		/\b(mr|mrs|ms|dr|prof|professor|doctor|sir|madam)\b/i
	];
	
	if (titlePatterns.some(pattern => pattern.test(fullName))) {
		return false;
	}
	
	// Reject if it contains common non-name words
	const nonNameWords = [
		'and', 'or', 'the', 'of', 'in', 'at', 'to', 'for', 'with', 'by',
		'from', 'up', 'about', 'into', 'through', 'during', 'before',
		'after', 'above', 'below', 'between', 'among', 'under', 'over'
	];
	
	if (words.some(word => nonNameWords.includes(word.toLowerCase()))) {
		return false;
	}
	
	return true;
}

// Helper function to check if a string is in title case
function isTitleCase(str: string): boolean {
	const words = str.split(/\s+/);
	return words.every(word => 
		word.length > 0 && 
		word[0] === word[0].toUpperCase() && 
		word.slice(1) === word.slice(1).toLowerCase()
	);
}

export function extractProfileFields(text: string): Partial<CandidateProfile> {
	const result: Partial<CandidateProfile> = {};
	
	// Debug logging
	console.log('=== RESUME EXTRACTION DEBUG ===');
	console.log('Text preview:', text.substring(0, 300) + '...');
	
	// Enhanced email extraction
	const emailMatch = text.match(emailRegex);
	if (emailMatch) result.email = emailMatch[0];

	// Enhanced phone extraction with multiple patterns
	const phonePatterns = [
		// US format: (123) 456-7890, 123-456-7890, 123.456.7890, 123 456 7890
		/(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/,
		// International format: +1 123 456 7890, +1-123-456-7890
		/\+?1[-.\s]?([0-9]{3})[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/,
		// Simple 10-digit: 1234567890
		/\b([0-9]{3})([0-9]{3})([0-9]{4})\b/
	];

	for (const pattern of phonePatterns) {
		const phoneMatch = text.match(pattern);
		if (phoneMatch) {
			// Extract digits and store in normal format (10 digits)
			const digits = phoneMatch[0].replace(/\D/g, '');
			if (digits.length === 10) {
				result.phone = digits;
				break;
			} else if (digits.length === 11 && digits.startsWith('1')) {
				// Remove leading 1 for US numbers
				result.phone = digits.substring(1);
				break;
			}
		}
	}

	// Simplified and more robust name extraction
	const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
	console.log('First 10 lines:', lines.slice(0, 10));
	
	// Strategy 1: Simple approach - look for the first line that looks like a name
	for (let i = 0; i < Math.min(lines.length, 10); i++) {
		const line = lines[i];
		console.log(`Checking line ${i}: "${line}"`);
		
		// Basic checks to skip obvious non-names
		if (line.length < 3 || line.length > 50) continue;
		if (line.toLowerCase().includes('resume') || 
			line.toLowerCase().includes('curriculum') ||
			line.toLowerCase().includes('vitae') ||
			line.toLowerCase().includes('cv') ||
			line.includes('@') ||
			line.match(/\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/)) {
			continue;
		}
		
		// Check if it looks like a name (2-4 words, mostly letters)
		const words = line.split(/\s+/);
		if (words.length >= 2 && words.length <= 4) {
			// Check if all words are mostly letters and start with capital
			const isValidName = words.every(word => 
				word.length >= 2 && 
				/^[A-Za-z]+([-'.][A-Za-z]+)*$/.test(word) &&
				word[0] === word[0].toUpperCase()
			);
			
			if (isValidName) {
				result.name = line;
				console.log(`FOUND NAME: "${line}"`);
				break;
			}
		}
	}
	
	// Strategy 2: If no name found, look for email prefix as name hint
	if (!result.name && result.email) {
		console.log('Trying email prefix strategy...');
		const emailPrefix = result.email.split('@')[0];
		// Convert common email patterns to names
		const nameFromEmail = emailPrefix
			.replace(/[._-]/g, ' ')
			.replace(/\d+/g, '')
			.split(' ')
			.map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
			.filter(word => word.length > 1)
			.join(' ');
		
		if (nameFromEmail.split(' ').length >= 2) {
			result.name = nameFromEmail;
			console.log(`EMAIL PREFIX FOUND NAME: "${nameFromEmail}"`);
		}
	}

	console.log('Final extraction result:', result);
	console.log('=== END RESUME EXTRACTION DEBUG ===');
	
	// Additional debugging for name extraction
	if (!result.name) {
		console.warn('⚠️ NO NAME EXTRACTED - Debugging info:');
		console.log('Text length:', text.length);
		console.log('First 20 lines:', lines.slice(0, 20));
		console.log('Lines that passed isNonNameLine check:', lines.filter(line => !isNonNameLine(line)).slice(0, 10));
	}
	
	return result;
}

export const ProfileSchema = z.object({
	name: z.string().min(2),
	email: z.string().email(),
	phone: z.string().min(7)
});

export function validateProfile(p: Partial<CandidateProfile>): { valid: boolean; missing: Array<'name' | 'email' | 'phone'> } {
	const missing: Array<'name' | 'email' | 'phone'> = [];
	if (!p.name) missing.push('name');
	if (!p.email) missing.push('email');
	if (!p.phone) missing.push('phone');
	return { valid: missing.length === 0, missing };
}
