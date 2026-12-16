import { createRoot } from 'react-dom/client';
import '@fontsource-variable/urbanist/wght.css';
import '@fontsource-variable/manrope/wght.css';
import './admin.css';
import Admin from './Admin.jsx';

createRoot(document.getElementById('admin')).render(<Admin />);
