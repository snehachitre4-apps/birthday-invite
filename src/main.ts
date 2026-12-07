import './styles/base.css';
import { loadTheme } from './ui/loadTheme';
import { renderInvite } from './ui/invite';
import { renderRsvpForm } from './ui/rsvpForm';

const app = document.querySelector<HTMLElement>('#app')!;

loadTheme()
  .then((theme) => renderRsvpForm(renderInvite(app, theme), theme))
  .catch((err: Error) => {
    app.innerHTML = '<p class="card">Sorry, the invite could not load. Please try again later.</p>';
    console.error(err);
  });
