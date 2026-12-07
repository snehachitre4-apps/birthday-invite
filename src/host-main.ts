import './styles/base.css';
import { loadTheme } from './ui/loadTheme';
import { renderHost } from './ui/host';

const app = document.querySelector<HTMLElement>('#app')!;

loadTheme()
  .then((theme) => renderHost(app, theme))
  .catch((err: Error) => {
    app.innerHTML = '<p class="card">The guest list could not load.</p>';
    console.error(err);
  });
