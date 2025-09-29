import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, Form, Input, Modal, Space, Typography, Upload, message, Progress, Statistic, Row, Col } from 'antd';
import { InboxOutlined, ClockCircleOutlined, CheckCircleOutlined, TrophyOutlined } from '@ant-design/icons';
import { RcFile, UploadProps } from 'antd/es/upload';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { CandidateProfile, Question } from '@/types';
import { extractProfileFields, extractTextFromDocx, extractTextFromPdf, validateProfile } from '@/utils/resume';
import { nextQuestion, resetInterview, setMissingFields, setProfile, setRemaining, startInterview, submitAnswer, tick } from '@/store/interviewSessionSlice';
import { addCandidate } from '@/store/candidatesSlice';
import { v4 as uuid } from 'uuid';

const { Title, Paragraph, Text } = Typography;

export default function IntervieweePage() {
	const dispatch = useDispatch();
	const session = useSelector((s: RootState) => s.session);
	const [form] = Form.useForm();
	const currentQuestion: Question | undefined = session.questions[session.currentIndex];
	const [input, setInput] = useState('');
	const [showSubmitted, setShowSubmitted] = useState(false);
	const [pendingReset, setPendingReset] = useState(false);
	const [countdown, setCountdown] = useState(5);
	const timerRef = useRef<number | null>(null);
	const countdownRef = useRef<number | null>(null);

	useEffect(() => {
		if (!currentQuestion || session.status !== 'in_progress') return;
		// reset remaining for fresh question
		dispatch(setRemaining(currentQuestion.timeLimitSec));
		if (timerRef.current) window.clearInterval(timerRef.current);
		timerRef.current = window.setInterval(() => {
			dispatch(tick());
		}, 1000) as unknown as number;
		return () => {
			if (timerRef.current) window.clearInterval(timerRef.current);
		};
	}, [currentQuestion?.id, session.status]);

	// Cleanup timers on unmount
	useEffect(() => {
		return () => {
			if (timerRef.current) window.clearInterval(timerRef.current);
			if (countdownRef.current) window.clearInterval(countdownRef.current);
		};
	}, []);

	useEffect(() => {
		if (session.status === 'in_progress' && session.remainingSec <= 0 && currentQuestion) {
			dispatch(submitAnswer({ answer: input, auto: true }));
			setInput('');
			dispatch(nextQuestion());
		}
	}, [session.remainingSec]);

	useEffect(() => {
		if (session.status === 'completed' && session.profile && session.questions.length === 6 && session.score !== undefined && session.summary) {
			const answers = Object.values(session.answers);
			dispatch(addCandidate({
				id: uuid(),
				profile: session.profile,
				score: session.score,
				summary: session.summary,
				createdAt: Date.now(),
				answers,
				questions: session.questions
			}));
			setShowSubmitted(true);
			setPendingReset(true);
			setCountdown(5);
			
			// Start countdown timer
			countdownRef.current = window.setInterval(() => {
				setCountdown(prev => {
					if (prev <= 1) {
						dispatch(resetInterview());
						setShowSubmitted(false);
						setPendingReset(false);
						if (countdownRef.current) {
							clearInterval(countdownRef.current);
							countdownRef.current = null;
						}
						return 0;
					}
					return prev - 1;
				});
			}, 1000);
		}
		// Clear Interviewee dashboard after reset
		if (session.status === 'idle') {
			setInput('');
			if (countdownRef.current) {
				clearInterval(countdownRef.current);
				countdownRef.current = null;
			}
		}
	}, [session.status]);

	const beforeUpload: UploadProps['beforeUpload'] = async (file: RcFile) => {
		const isPdf = file.type === 'application/pdf';
		const isDocx = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
		if (!isPdf && !isDocx) {
			message.error('Invalid file. Please upload a PDF (preferred) or DOCX.');
			return Upload.LIST_IGNORE;
		}
		
		try {
			const text = isPdf ? await extractTextFromPdf(file) : await extractTextFromDocx(file);
			const fields = extractProfileFields(text);
			const { valid, missing } = validateProfile(fields);
			const profile: CandidateProfile = {
				name: fields.name || '',
				email: fields.email || '',
				phone: fields.phone || '',
				resumeFileName: file.name,
				resumeText: text
			};
			
			// Only reset if we're starting a completely new session
			// Don't reset if we're just updating profile information
			if (session.status === 'idle' || session.status === 'completed') {
				dispatch(resetInterview());
			}
			
			dispatch(setProfile(profile));
			dispatch(setMissingFields(missing));
			
			// Update form with extracted values and clear validation errors
			form.setFieldsValue(profile);
			form.validateFields(['name']).catch(() => {}); // Clear any existing validation errors
			
			if (missing.length === 0) {
				dispatch(startInterview());
			}
			message.success('Resume parsed successfully!');
		} catch (e) {
			console.error(e);
			message.error('Failed to parse resume. Please upload a valid PDF or DOCX.');
		}
		return Upload.LIST_IGNORE;
	};

	const onManualStart = () => {
		if (session.missingFields.length === 0 && session.profile) dispatch(startInterview());
	};

	// No auto-hide, reset only after closing popup

	return (
		<Space direction="vertical" size={24} style={{ width: '100%' }}>
			<Card 
				title={
					<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<InboxOutlined style={{ color: '#1890ff' }} />
						<span>📄 Upload Resume</span>
					</div>
				}
				style={{ 
					background: 'linear-gradient(135deg, #ffffff 0%, #faf5ff 100%)',
					border: '2px dashed #8b5cf6',
					borderRadius: '16px',
					boxShadow: '0 8px 32px rgba(139, 92, 246, 0.1)'
				}}
			>
				<Upload.Dragger 
					multiple={false} 
					beforeUpload={beforeUpload} 
					showUploadList={false} 
					accept=".pdf,.docx"
					style={{ background: 'transparent' }}
				>
					<p className="ant-upload-drag-icon" style={{ fontSize: '48px', color: '#1890ff' }}>
						<InboxOutlined />
					</p>
					<p className="ant-upload-text" style={{ fontSize: '16px', fontWeight: '600' }}>
						Click or drag file to this area to upload
					</p>
					<p className="ant-upload-hint" style={{ color: '#666' }}>
						PDF preferred, DOCX also supported. We automatically extract your Name, Email, and Phone number.
						If any information is missing, you'll be prompted to provide it before starting the interview.
					</p>
				</Upload.Dragger>
			</Card>


			{session.profile && (
				<Card 
					title={
						<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
							<CheckCircleOutlined style={{ color: '#52c41a' }} />
							<span>👤 Profile Information</span>
						</div>
					}
					style={{ 
						background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
						borderRadius: '16px',
						boxShadow: '0 8px 32px rgba(139, 92, 246, 0.1)',
						border: '1px solid rgba(139, 92, 246, 0.1)'
					}}
				>
					   <Form
							form={form}
							layout="vertical"
							initialValues={session.profile}
							onValuesChange={(_, all) => {
								const missing: Array<'name' | 'email' | 'phone'> = [];
								
								// Simple name validation: just check it exists and has some content
								if (!all.name || all.name.trim().length < 2) {
									missing.push('name');
								}
								
								if (!all.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(all.email)) missing.push('email');
								// Phone validation: must be exactly 10 digits
								const phoneDigits = (all.phone || '').replace(/\D/g, '');
								if (!phoneDigits || phoneDigits.length !== 10) missing.push('phone');
								dispatch(setProfile(all as CandidateProfile));
								dispatch(setMissingFields(missing));
							}}
						>
						<Form.Item 
							label="Name" 
							name="name" 
							rules={[
								{
									required: true,
									message: 'Please enter the candidate name'
								}
							]}
						>
							<Input placeholder="Candidate name (e.g. John Doe)" size="large" maxLength={40} />
						</Form.Item>
						<Form.Item label="Email" name="email" required>
							<Input placeholder="you@example.com" size="large" />
						</Form.Item>
						<Form.Item 
							label="Phone Number" 
							name="phone" 
							required
							rules={[
								{
									validator: (_, value) => {
										const digits = (value || '').replace(/\D/g, '');
										if (!digits || digits.length !== 10) {
											return Promise.reject('Phone number must be exactly 10 digits (e.g., 123-456-7890)');
										}
										return Promise.resolve();
									}
								}
							]}
						>
							<Input 
								placeholder="1234567890" 
								size="large" 
								maxLength={10}
								inputMode="numeric"
								onChange={(e) => {
									// Only allow digits and limit to 10
									const value = e.target.value.replace(/\D/g, '').slice(0, 10);
									e.target.value = value;
								}}
							/>
						</Form.Item>
						{session.missingFields.length > 0 && (
							<Alert 
								type="warning" 
								showIcon 
								message={
									<div>
										<strong>Missing Information:</strong> {session.missingFields.join(', ')}
										<br />
										<small style={{ color: '#666' }}>
											Please fill in the missing fields above to start your interview. 
											The chatbot will collect this information before beginning the interview process.
										</small>
									</div>
								}
								style={{ marginBottom: '16px' }}
							/>
						)}
					<Button 
						type="primary" 
						size="large"
						onClick={onManualStart} 
						disabled={session.missingFields.length > 0}
						className="btn-start"
						style={{
							borderRadius: '8px',
							height: '48px',
							fontSize: '16px',
							fontWeight: '600'
						}}
					>
							🚀 Start Interview
						</Button>
					</Form>
				</Card>
			)}

			{session.status === 'in_progress' && currentQuestion && (
				<Card 
					title={
						<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
							<ClockCircleOutlined style={{ color: '#fa8c16' }} />
							<span>Question {session.currentIndex + 1} of {session.questions.length}</span>
							<span style={{ 
								background: currentQuestion.difficulty === 'easy' ? '#52c41a' : 
											currentQuestion.difficulty === 'medium' ? '#fa8c16' : '#f5222d',
								color: 'white',
								padding: '4px 8px',
								borderRadius: '4px',
								fontSize: '12px',
								fontWeight: '600'
							}}>
								{currentQuestion.difficulty.toUpperCase()}
							</span>
						</div>
					}
					style={{ 
						background: 'linear-gradient(135deg, #ffffff 0%, #fef3c7 100%)',
						borderRadius: '16px',
						boxShadow: '0 8px 32px rgba(139, 92, 246, 0.1)',
						border: '1px solid rgba(139, 92, 246, 0.1)'
					}}
				>
					<Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
						<Col span={24}>
							<Progress 
								percent={Math.round(((currentQuestion.timeLimitSec - session.remainingSec) / currentQuestion.timeLimitSec) * 100)}
								strokeColor={{
									'0%': '#108ee9',
									'100%': '#87d068',
								}}
								showInfo={false}
							/>
						</Col>
						<Col span={24}>
							<Statistic
								title="Time Remaining"
								value={session.remainingSec}
								suffix="seconds"
								valueStyle={{ 
									color: session.remainingSec < 10 ? '#f5222d' : '#1890ff',
									fontSize: '24px',
									fontWeight: 'bold'
								}}
								prefix={<ClockCircleOutlined />}
							/>
						</Col>
					</Row>
					
					<Paragraph style={{ 
						fontSize: '16px', 
						fontWeight: '500',
						background: '#f8f9fa',
						padding: '16px',
						borderRadius: '8px',
						border: '1px solid #e9ecef'
					}}>
						{currentQuestion.text}
					</Paragraph>
					
					<Input.TextArea 
						rows={6} 
						value={input} 
						onChange={(e) => setInput(e.target.value)} 
						placeholder="Type your answer here..." 
						style={{ 
							fontSize: '14px',
							borderRadius: '8px'
						}}
					/>
					
					<Space style={{ marginTop: '16px' }}>
						<Button
							type="primary"
							size="large"
							onClick={() => {
								dispatch(submitAnswer({ answer: input }));
								setInput('');
								dispatch(nextQuestion());
							}}
							className="btn-submit"
							style={{
								borderRadius: '8px',
								height: '48px',
								fontSize: '16px',
								fontWeight: '600'
							}}
						>
							✅ Submit Answer
						</Button>
			{/* Success Popup Modal (only after all answers submitted) */}
			<Modal
				open={showSubmitted}
				footer={null}
				closable={true}
				centered
				width={350}
				bodyStyle={{ textAlign: 'center', padding: '32px 16px' }}
				style={{ borderRadius: '16px' }}
				closeIcon={<span style={{ fontSize: '22px', color: '#52c41a' }}>&times;</span>}
				onCancel={() => {
					setShowSubmitted(false);
					// Don't reset immediately, let the user see their results
					// Reset will happen when they start a new interview
				}}
			>
				<CheckCircleOutlined style={{ fontSize: '48px', color: '#52c41a', marginBottom: '16px' }} />
				<div style={{ fontSize: '20px', fontWeight: '600', marginBottom: '8px' }}>
					Successfully submitted!
				</div>
				<div style={{ fontSize: '15px', color: '#666' }}>
					All your answers have been recorded and saved.
				</div>
				<div style={{ fontSize: '13px', color: '#999', marginTop: '8px' }}>
					The system will reset automatically in {countdown} seconds for the next candidate.
				</div>
			</Modal>
					</Space>
				</Card>
			)}

			{session.status === 'completed' && (
				<Card 
					title={
						<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
							<TrophyOutlined style={{ color: '#faad14' }} />
							<span>🏆 Interview Completed</span>
						</div>
					}
					style={{ 
						background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
						borderRadius: '20px',
						border: '3px solid #8b5cf6',
						boxShadow: '0 20px 60px rgba(139, 92, 246, 0.2)'
					}}
				>
					<Row gutter={[24, 24]}>
						<Col span={24}>
							<div style={{ textAlign: 'center', marginBottom: '24px' }}>
								<Statistic
									title="Final Score"
									value={session.score}
									suffix="%"
									valueStyle={{ 
										color: session.score >= 85 ? '#52c41a' : 
											   session.score >= 70 ? '#1890ff' : 
											   session.score >= 55 ? '#fa8c16' : '#f5222d',
										fontSize: '48px',
										fontWeight: 'bold'
									}}
									prefix={<TrophyOutlined />}
								/>
								<div style={{ 
									fontSize: '18px',
									fontWeight: '600',
									color: session.score >= 85 ? '#52c41a' : 
										   session.score >= 70 ? '#1890ff' : 
										   session.score >= 55 ? '#fa8c16' : '#f5222d',
									marginTop: '8px'
								}}>
									{session.score >= 85 ? '🌟 Excellent!' : 
									 session.score >= 70 ? '👍 Good Job!' : 
									 session.score >= 55 ? '📈 Keep Improving!' : '💪 Keep Learning!'}
								</div>
							</div>
						</Col>
						<Col span={24}>
							<Card 
								title="📋 Detailed Analysis" 
								size="small"
								style={{ background: '#f8f9fa' }}
							>
								<Paragraph style={{ 
									whiteSpace: 'pre-line', 
									fontSize: '14px',
									lineHeight: '1.6',
									margin: 0
								}}>
									{session.summary}
								</Paragraph>
							</Card>
						</Col>
						<Col span={24}>
						<Alert 
							type="success" 
							message="🎉 Interview completed successfully! Your results have been saved to the Interviewer dashboard." 
							showIcon 
							style={{ 
								fontSize: '16px',
								borderRadius: '8px',
								background: '#f6ffed',
								border: '1px solid #b7eb8f'
							}}
						/>
						</Col>
						<Col span={24} style={{ textAlign: 'center', marginTop: '16px' }}>
							<Button 
								type="primary" 
								size="large"
								onClick={() => {
									dispatch(resetInterview());
									setShowSubmitted(false);
									setPendingReset(false);
								}}
								style={{
									borderRadius: '8px',
									height: '48px',
									fontSize: '16px',
									fontWeight: '600',
									background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
									border: 'none'
								}}
							>
								🔄 Start New Interview
							</Button>
						</Col>
					</Row>
				</Card>
			)}

			<WelcomeBack visible={session.status !== 'idle' && session.status !== 'completed'} />
		</Space>
	);
}

function WelcomeBack({ visible }: { visible: boolean }) {
	const [open, setOpen] = useState(false);
	useEffect(() => setOpen(visible), [visible]);
	return (
		<Modal open={open} onCancel={() => setOpen(false)} onOk={() => setOpen(false)} title="Welcome Back">
			If you were in the middle of a session, your progress has been restored.
		</Modal>
	);
}
