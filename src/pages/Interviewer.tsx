import { useMemo, useState } from 'react';
import { Drawer, Input, Space, Table, Tag, Typography, Card, Row, Col, Statistic } from 'antd';
import { SearchOutlined, UserOutlined, TrophyOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { CandidateRecord } from '@/types';

const { Title, Paragraph, Text } = Typography;

function scoreToTag(score: number) {
	if (score >= 90) return <Tag color="green">Excellent</Tag>;
	if (score >= 75) return <Tag color="blue">Good</Tag>;
	if (score >= 60) return <Tag color="gold">Average</Tag>;
	return <Tag color="red">Needs Improvement</Tag>;
}

function cleanName(raw: string): string {
	if (!raw) return '';
	
	// If it looks like a proper name (2-4 words, letters only), return as is
	const words = raw.trim().split(/\s+/);
	if (words.length >= 2 && words.length <= 4 && 
		words.every(word => /^[A-Za-z]+(-[A-Za-z]+)?$/.test(word))) {
		return raw.trim();
	}
	
	// Otherwise, try to extract name from the text
	// Take only the first line or up to common separators
	let first = raw.split(/\r?\n/)[0] || raw;
	
	// Remove common resume sections and contact info
	first = first.replace(/\b(resume|curriculum|vitae|contact|personal|objective|summary|experience|education|skills|projects|gmail|email|linkedin|phone|@|engineer|developer|manager|analyst|consultant|specialist|coordinator|director|lead|senior|junior|intern)\b.*$/i, '').trim();
	
	// Remove phone numbers and emails
	first = first.replace(/\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/g, '').trim();
	first = first.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '').trim();
	
	// Collapse multiple spaces and clean up
	first = first.replace(/\s{2,}/g, ' ').trim();
	
	// If still too long or contains unwanted content, try to extract just the first 2-4 words
	if (first.length > 50 || first.split(/\s+/).length > 4) {
		const cleanWords = first.split(/\s+/)
			.filter(word => /^[A-Za-z]+(-[A-Za-z]+)?$/.test(word))
			.slice(0, 4);
		first = cleanWords.join(' ');
	}
	
	// Final cleanup
	first = first.replace(/\s{2,}/g, ' ').trim();
	
	// If still empty or too short, return a fallback
	if (!first || first.length < 2) {
		return 'Unknown Candidate';
	}
	
	return first;
}

export default function InterviewerPage() {
	const candidates = useSelector((s: RootState) => s.candidates.list);
	const [query, setQuery] = useState('');
	const [selected, setSelected] = useState<CandidateRecord | null>(null);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return candidates;
		return candidates.filter((c) =>
			[c.profile.name, c.profile.email, c.profile.phone, c.summary]
				.filter(Boolean)
				.some((v) => v!.toLowerCase().includes(q))
		);
	}, [candidates, query]);

	return (
		<Space direction="vertical" style={{ width: '100%' }} size={24}>
			<Card 
				title={
					<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<TrophyOutlined style={{ color: '#faad14' }} />
						<span>📊 Candidate Dashboard</span>
					</div>
				}
				style={{ 
					background: 'linear-gradient(135deg, #ffffff 0%, #faf5ff 100%)',
					borderRadius: '16px',
					boxShadow: '0 8px 32px rgba(139, 92, 246, 0.1)',
					border: '1px solid rgba(139, 92, 246, 0.1)'
				}}
			>
				<Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
					<Col span={24}>
						<Input.Search 
							placeholder="🔍 Search candidates by name, email, or phone..." 
							allowClear 
							enterButton
							value={query}
							onSearch={(val) => setQuery(val.trim())}
							onChange={(e) => setQuery(e.target.value)} 
							size="large"
							prefix={<SearchOutlined />}
							style={{ 
								width: '100%',
								maxWidth: '500px'
							}} 
						/>
					</Col>
					<Col span={24}>
						<Statistic
							title="Total Candidates"
							value={candidates.length}
							prefix={<UserOutlined />}
							valueStyle={{ color: '#1890ff' }}
						/>
					</Col>
				</Row>
			</Card>

			<Card 
				style={{ 
					background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
					borderRadius: '16px',
					boxShadow: '0 12px 40px rgba(139, 92, 246, 0.1)',
					border: '1px solid rgba(139, 92, 246, 0.1)'
				}}
			>
				<Table
					rowKey={(r) => r.id}
					dataSource={filtered}
					onRow={(r) => ({ 
						onClick: () => setSelected(r),
						style: { cursor: 'pointer' }
					})}
					columns={[
						{ 
							title: '👤 Name', 
							key: 'name', 
							render: (_: any, r: CandidateRecord) => (
								<div style={{ fontWeight: '600', fontSize: '14px' }}>
									{cleanName(r.profile.name)}
								</div>
							)
						},
						{ 
							title: '📧 Email', 
							key: 'email', 
							render: (_: any, r: CandidateRecord) => (
								<div style={{ fontSize: '13px', color: '#666' }}>
									{r.profile.email}
								</div>
							)
						},
						{ 
							title: '📱 Phone Number', 
							key: 'phone', 
							render: (_: any, r: CandidateRecord) => (
								<div style={{ fontSize: '13px', color: '#666' }}>
									{r.profile.phone}
								</div>
							)
						},
						{ 
							title: '🎯 Score', 
							dataIndex: 'score', 
							sorter: (a: any, b: any) => a.score - b.score,
							render: (score: number) => (
								<div style={{ 
									fontSize: '16px', 
									fontWeight: 'bold',
									color: score >= 85 ? '#52c41a' : 
										   score >= 70 ? '#1890ff' : 
										   score >= 55 ? '#fa8c16' : '#f5222d'
								}}>
									{score}%
								</div>
							)
						},
						{ 
							title: '⭐ Rating', 
							key: 'rating', 
							render: (_: any, r: CandidateRecord) => scoreToTag(r.score) 
						},
						{ 
							title: '📝 Summary', 
							key: 'summary', 
							render: (_: any, r: CandidateRecord) => (
								<div style={{ 
									fontSize: '12px', 
									color: '#666',
									maxWidth: '200px',
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap'
								}}>
									{r.summary?.slice(0, 100) || ''}...
								</div>
							)
						}
					]}
					pagination={{ pageSize: 10 }}
				/>
			</Card>

			<Drawer 
				open={!!selected} 
				onClose={() => setSelected(null)} 
				width={600} 
				title={
					<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<UserOutlined style={{ color: '#1890ff' }} />
						<span>{selected?.profile.name && cleanName(selected.profile.name)}</span>
					</div>
				}
				style={{ borderRadius: '16px' }}
			>
				{selected && (
					<Space direction="vertical" style={{ width: '100%' }} size={16}>
						<Card title="👤 Profile Information" size="small">
							<Row gutter={[16, 8]}>
								<Col span={12}>
									<Text strong>📧 Email:</Text><br />
									<Text>{selected.profile.email}</Text>
								</Col>
								<Col span={12}>
									<Text strong>📱 Phone Number:</Text><br />
									<Text>{selected.profile.phone}</Text>
								</Col>
							</Row>
						</Card>

						<Card title="🎯 Evaluation Results" size="small">
							<Row gutter={[16, 16]}>
								<Col span={12}>
									<Statistic
										title="Final Score"
										value={selected.score}
										suffix="%"
										valueStyle={{ 
											color: selected.score >= 85 ? '#52c41a' : 
												   selected.score >= 70 ? '#1890ff' : 
												   selected.score >= 55 ? '#fa8c16' : '#f5222d',
											fontSize: '24px'
										}}
										prefix={<TrophyOutlined />}
									/>
								</Col>
								<Col span={12}>
									<div style={{ paddingTop: '8px' }}>
										{scoreToTag(selected.score)}
									</div>
								</Col>
							</Row>
						</Card>

						<Card title="📋 Detailed Analysis" size="small">
							<Paragraph style={{ 
								whiteSpace: 'pre-line', 
								fontSize: '13px',
								lineHeight: '1.5',
								margin: 0
							}}>
								{selected.summary}
							</Paragraph>
						</Card>

						<Card title="💬 Interview Q&A History" size="small">
							{selected.answers.map((a, index) => (
								<Card key={a.questionId} size="small" style={{ marginBottom: '12px' }}>
									<Text strong style={{ color: '#1890ff' }}>
										Q{index + 1}:
									</Text>
									<Paragraph style={{ margin: '8px 0', fontSize: '13px' }}>
										{selected.questions.find((q) => q.id === a.questionId)?.text}
									</Paragraph>
									<Text strong style={{ color: '#52c41a' }}>
										Answer:
									</Text>
									<Paragraph style={{ margin: '8px 0', fontSize: '13px' }}>
										{a.answer}
									</Paragraph>
								</Card>
							))}
						</Card>
					</Space>
				)}
			</Drawer>
		</Space>
	);
}
