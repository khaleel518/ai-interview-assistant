import { Layout, Tabs, Spin, Typography } from 'antd';
import { useLocation, useNavigate, Routes, Route } from 'react-router-dom';
import { useMemo } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './store';
import IntervieweePage from '@/pages/Interviewee';
import InterviewerPage from '@/pages/Interviewer';

const { Title } = Typography;

export default function App() {
	const navigate = useNavigate();
	const location = useLocation();

	const activeKey = useMemo(() => {
		if (location.pathname.startsWith('/interviewer')) return 'interviewer';
		return 'interviewee';
	}, [location.pathname]);

	return (
		<Provider store={store}>
			<PersistGate
				loading={
					<div style={{ 
						display: 'flex', 
						alignItems: 'center', 
						justifyContent: 'center', 
						minHeight: '100vh',
						background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
					}}>
						<Spin size="large" />
					</div>
				}
				persistor={persistor}
			>
				<Layout style={{ 
					minHeight: '100vh',
					background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 50%, #e9d5ff 100%)'
				}}>
					<Layout.Header style={{
						background: 'linear-gradient(135deg, #8b5cf6 0%, #a855f7 50%, #c084fc 100%)',
						boxShadow: '0 8px 32px rgba(139, 92, 246, 0.3)',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						borderBottom: '3px solid rgba(255,255,255,0.2)'
					}}>
						<Title level={2} style={{ 
							color: '#fff', 
							margin: 0,
							textShadow: '2px 2px 8px rgba(0,0,0,0.3)',
							fontWeight: '700',
							letterSpacing: '0.5px'
						}}>
							💼 AI Interview Assistant
						</Title>
					</Layout.Header>
					<Layout.Content style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
						<Tabs
							activeKey={activeKey}
							onChange={(key) => navigate(key === 'interviewer' ? '/interviewer' : '/')}
							items={[
								{ 
									key: 'interviewee', 
									label: '👤 Interviewee', 
									children: <Routes><Route path="/" element={<IntervieweePage />} /></Routes> 
								},
								{ 
									key: 'interviewer', 
									label: '📊 Interviewer Dashboard', 
									children: <Routes><Route path="/interviewer" element={<InterviewerPage />} /></Routes> 
								}
							]}
							style={{
								background: 'linear-gradient(135deg, #ffffff 0%, #faf5ff 100%)',
								borderRadius: '20px',
								boxShadow: '0 20px 60px rgba(139, 92, 246, 0.15)',
								overflow: 'hidden',
								border: '1px solid rgba(139, 92, 246, 0.1)'
							}}
							tabBarStyle={{
								background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
								margin: 0,
								padding: '0 32px',
								borderRadius: '20px 20px 0 0',
								borderBottom: '2px solid rgba(139, 92, 246, 0.1)'
							}}
						/>
					</Layout.Content>
				</Layout>
			</PersistGate>
		</Provider>
	);
}
