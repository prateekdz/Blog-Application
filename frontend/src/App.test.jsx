import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import App from './App';

vi.mock('./components/Navbar', () => ({ default: () => <nav>Navigation</nav> }));
vi.mock('./components/Footer', () => ({ default: () => <footer>Footer</footer> }));
vi.mock('./pages/Home', () => ({ default: () => <h1>Home page</h1> }));
vi.mock('./pages/PostDetail', () => ({ default: () => <h1>Post detail</h1> }));
vi.mock('./pages/Login', () => ({ default: () => <h1>Login page</h1> }));
vi.mock('./pages/Register', () => ({ default: () => <h1>Register page</h1> }));
vi.mock('./pages/NewPost', () => ({ default: () => <h1>New post page</h1> }));

function renderRoute(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

test('renders the home route', () => {
  renderRoute('/');
  expect(screen.getByRole('heading', { name: 'Home page' })).toBeInTheDocument();
});

test('renders protected route pages', () => {
  renderRoute('/login');
  expect(screen.getByRole('heading', { name: 'Login page' })).toBeInTheDocument();
});
