import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './style.css';
import { attractScreen } from './screens/attract';
import { fitWindow, watchFullscreen } from './ui/window';

fitWindow();
watchFullscreen();
attractScreen();
