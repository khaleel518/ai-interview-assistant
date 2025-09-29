import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import App from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
	<React.StrictMode>
		<ConfigProvider theme={{ token: { colorPrimary: '#1677ff' } }}>
			<AntApp>
				<BrowserRouter>
					<App />
				</BrowserRouter>
			</AntApp>
		</ConfigProvider>
	</React.StrictMode>
);
