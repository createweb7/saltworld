'use client';

// Customer identity for the header (avatar, "Sign in"). Loaded in the browser
// from /api/customer/me once per full page load, so the pages themselves don't
// read the session cookie and can be served from the cache. Sign-in and
// sign-out both do a full page navigation (see auth-widget.jsx +
// account/login), which loads it afresh.

import { createContext, useContext, useEffect, useState } from 'react';

const CustomerContext = createContext({ customer: null, ready: false });

export function CustomerProvider({ children }) {
  const [state, setState] = useState({ customer: null, ready: false });
  useEffect(() => {
    let live = true;
    fetch('/api/customer/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((j) => { if (live) setState({ customer: j?.customer || null, ready: true }); });
    return () => { live = false; };
  }, []);
  return <CustomerContext.Provider value={state}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  return useContext(CustomerContext).customer;
}

// False until /api/customer/me has answered: lets the header hold its place
// instead of showing "Sign in" to someone who is signed in.
export function useCustomerReady() {
  return useContext(CustomerContext).ready;
}
