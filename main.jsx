import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { ToastProvider, AuthProvider, CartProvider, WishlistProvider } from './context';
import './index.css';
createRoot(document.getElementById('root')).render(
  <React.StrictMode><BrowserRouter><ToastProvider><AuthProvider><CartProvider><WishlistProvider><App /></WishlistProvider></CartProvider></AuthProvider></ToastProvider></BrowserRouter></React.StrictMode>);
