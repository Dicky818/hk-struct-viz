import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './index.css';
import { App } from './App';
import { readRefinementExample } from './data/refinementRoute';

function mount() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

const { search, hash } = window.location;
if (readRefinementExample(search, hash)) {
  // Shared state wins in the parser. Await illustrative state before mounting.
  void import('./data/bootRefinementExample')
    .then(({ bootRefinementExample }) => bootRefinementExample(search, hash))
    .then(mount)
    .catch((error: unknown) => {
      console.error('Unable to initialize refinement example', error);
      const root = document.getElementById('root');
      if (root) {
        root.setAttribute('role', 'alert');
        root.textContent = '算例載入失敗，請重新整理。 Example failed to load. Please reload.';
      }
    });
} else {
  mount();
}
