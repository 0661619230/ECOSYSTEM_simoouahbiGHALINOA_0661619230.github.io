import React from 'react';
import { createRoot } from 'react-dom/client';
import BlogPage from './BlogPage';
import '../styles.css';
import '../client-theme.css';
import './blog.css';

createRoot(document.getElementById('blog-root')!).render(
  <React.StrictMode>
    <BlogPage />
  </React.StrictMode>,
);
