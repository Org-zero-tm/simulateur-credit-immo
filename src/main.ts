import './style.css';
import { renderApp } from './app';

const appRoot = document.querySelector<HTMLElement>('#app');

if (appRoot === null) {
  throw new Error('The application root element #app was not found.');
}

renderApp(appRoot);
