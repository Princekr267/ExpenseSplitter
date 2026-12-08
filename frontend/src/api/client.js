import axios from 'axios';
import { isValidNextUrl } from '../utils/url.js';

const rawEnvUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_API_URL) ||
  '/api';
const rawBaseURL = String(rawEnvUrl).trim();
const cleanBaseURL = rawBaseURL.replace(/\/+$/, '');
const baseURL = cleanBaseURL.endsWith('/api') ? cleanBaseURL : `${cleanBaseURL}/api`;

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Token management
 */
export function getStoredToken() {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('expensesplitter_token') || localStorage.getItem('splittrack_token');
  }
  return null;
}

export function setStoredToken(token) {
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('expensesplitter_token', token);
    } else {
      localStorage.removeItem('expensesplitter_token');
      localStorage.removeItem('splittrack_token');
    }
  }
}

export function clearStoredToken() {
  setStoredToken(null);
  disableDemoMode();
}

export function isDemoModeActive() {
  // Flag only: a leftover demo token must not keep demo mode alive after
  // the user exits (exiting clears the flag, and the token is cleared too).
  if (typeof window !== 'undefined') {
    return localStorage.getItem('expensesplitter_demo_mode') === 'true';
  }
  return false;
}

// Marker set ONLY by an explicit "try the demo" action. Demo mode used to
// switch itself on whenever the backend was unreachable, which silently
// signed logged-out visitors in as the Vikram demo account. That automatic
// path is gone (see the response interceptor), and any flag left behind by
// it is cleared on load by sanitizeDemoMode() below.
const DEMO_EXPLICIT_KEY = 'expensesplitter_demo_explicit';

export function enableDemoMode(user, opts = {}) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('expensesplitter_demo_mode', 'true');
      if (opts.explicit) {
        localStorage.setItem(DEMO_EXPLICIT_KEY, 'true');
      }
      // Never overwrite a stored real JWT with the demo token: a failed
      // request must not silently replace an authenticated session.
      const currentToken = localStorage.getItem('expensesplitter_token');
      if (!currentToken || currentToken === 'demo-token-active') {
        setStoredToken('demo-token-active');
      }
      if (user) {
        localStorage.setItem('expensesplitter_demo_user', JSON.stringify(user));
      }
    } catch {}
  }
}

export function disableDemoMode() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('expensesplitter_demo_mode');
      localStorage.removeItem(DEMO_EXPLICIT_KEY);
      localStorage.removeItem('expensesplitter_demo_user');
      // Also clear the demo token: leaving it behind makes the next visit
      // look like a demo session and strands the user on the demo host
      // after exiting. Only the demo token is cleared — never a real JWT.
      if (localStorage.getItem('expensesplitter_token') === 'demo-token-active') {
        clearStoredToken();
      }
    } catch {}
  }
}

// Heal browsers stranded in demo mode by the old automatic switch: a demo
// flag without the explicit marker was never chosen by the user, so drop it
// (with the demo token and demo user) before the first request runs.
// Runs once, at import time — client.js is imported before AuthContext
// boots, so a stranded visitor lands on the real login flow instead of
// waking up as the Vikram demo account again.
(function sanitizeDemoMode() {
  if (typeof window === 'undefined') return;
  try {
    if (
      localStorage.getItem('expensesplitter_demo_mode') === 'true' &&
      localStorage.getItem(DEMO_EXPLICIT_KEY) !== 'true'
    ) {
      disableDemoMode();
    }
  } catch {}
})();

let activeRequests = 0;
let serverWakingTimer = null;
let serverIsWaking = false;
let serverHasResponded =
  typeof window !== 'undefined' &&
  sessionStorage.getItem('expensesplitter_server_warm') === 'true';
const serverWakingListeners = new Set();

function updateServerWaking(isWaking) {
  if (serverIsWaking !== isWaking) {
    serverIsWaking = isWaking;
    serverWakingListeners.forEach((cb) => {
      try {
        cb(isWaking);
      } catch (e) {
        console.error('Error in server waking listener:', e);
      }
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('expensesplitter:server-waking', { detail: { isWaking } })
      );
    }
  }
}

export function onServerWakingChange(callback) {
  serverWakingListeners.add(callback);
  try {
    callback(serverIsWaking);
  } catch {}
  return () => serverWakingListeners.delete(callback);
}

export function isServerWaking() {
  return serverIsWaking;
}

// Demo mode only ever serves non-auth traffic. Auth endpoints that create
// or recover a real account (register, password recovery, reset) must always
// reach the real backend: answering them from the offline demo engine would
// tell a user their account exists when it does not. /auth/login stays on
// the demo adapter so an explicitly entered demo persona can sign in.
function isDemoAdapterAllowed(url) {
  if (!url) return true;
  let path = url;
  try {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      path = new URL(url).pathname;
    }
  } catch {}
  const cleanPath = path.split('?')[0].replace(/^\/api(?=\/|$)/, '') || '/';
  if (cleanPath === '/auth/login' || cleanPath.startsWith('/auth/login/')) return true;
  if (cleanPath === '/auth' || cleanPath.startsWith('/auth/')) return false;
  return true;
}

api.interceptors.request.use((config) => {
  // If demo mode is active, directly resolve via offline demo engine without making failing HTTP network calls
  if (isDemoModeActive() && isDemoAdapterAllowed(config.url)) {
    config.adapter = async (cfg) => {
      const responseData = handleOfflineFallback(cfg);
      return {
        data: responseData,
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        config: cfg,
        request: {},
      };
    };
  }

  const token = getStoredToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  activeRequests++;
  if (!serverHasResponded && activeRequests === 1 && !serverWakingTimer) {
    serverWakingTimer = setTimeout(() => {
      if (activeRequests > 0 && !serverHasResponded) {
        updateServerWaking(true);
      }
    }, 6000);
  }
  return config;
});

function handleRequestFinished(hasResponse = false) {
  if (hasResponse) {
    serverHasResponded = true;
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('expensesplitter_server_warm', 'true');
      } catch {}
    }
  }
  activeRequests = Math.max(0, activeRequests - 1);
  if (activeRequests === 0 || serverHasResponded) {
    if (serverWakingTimer) {
      clearTimeout(serverWakingTimer);
      serverWakingTimer = null;
    }
    updateServerWaking(false);
  }
}

const unauthorizedListeners = new Set();
let isRedirecting401 = false;
let redirectDebounceTimer = null;

export function onUnauthorized(callback) {
  unauthorizedListeners.add(callback);
  return () => unauthorizedListeners.delete(callback);
}

export function notifyUnauthorized() {
  unauthorizedListeners.forEach((cb) => {
    try {
      cb();
    } catch (e) {
      console.error('Error in unauthorized listener:', e);
    }
  });
}

export function isProtectedEndpoint(url) {
  if (!url) return false;
  let path = url;
  try {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      path = new URL(url).pathname;
    }
  } catch {}
  const cleanPath = path.split('?')[0].replace(/^\/api(?=\/|$)/, '') || '/';
  const publicPrefixes = [
    '/s/',
    '/s',
    '/invites/',
    '/invite/',
    '/auth/login',
    '/auth/register',
    '/auth/me',
    '/auth/recover',
    '/settings/public',
    '/health',
  ];
  return !publicPrefixes.some((prefix) => cleanPath === prefix || cleanPath.startsWith(prefix));
}

// ----------------------------------------------------
// Seamless Offline / Demo Mock Engine
// Activates ONLY when the backend server is unreachable
// ----------------------------------------------------
const DEMO_STATE_VERSION = 2;

const INITIAL_DEMO_STATE = {
  version: DEMO_STATE_VERSION,
  groups: [
    {
      id: '1',
      name: 'Maple House Flatbills',
      description: 'Monthly rent, electricity, Wi-Fi & shared supplies for Room 1-4',
      status: 'active',
      date: '2026-11-01',
      hostUpi: 'vikram@upi',
    },
    {
      id: '2',
      name: 'Goa Roadtrip 2026',
      description: 'Beach villa, car rental, and dinner outings',
      status: 'settled',
      date: '2026-10-15',
      hostUpi: 'vikram@upi',
    },
  ],
  people: [
    {
      id: 1,
      name: 'Vikram Sharma',
      phone: '9876543210',
      isHost: true,
      canViewAllBills: true,
      shareSplitsTotal: 1000000,
      paidExpensesTotal: 3500000,
      acceptedSentPaymentsTotal: 0,
      remainingToPay: 0,
      groupOwesYou: 2500000,
    },
    {
      id: 2,
      name: 'Alex Morgan',
      phone: '9876543211',
      isHost: false,
      canViewAllBills: true,
      shareSplitsTotal: 900000,
      paidExpensesTotal: 0,
      acceptedSentPaymentsTotal: 900000,
      remainingToPay: 0,
      groupOwesYou: 0,
    },
    {
      id: 3,
      name: 'Maya Chen',
      phone: '9876543212',
      isHost: false,
      canViewAllBills: true,
      shareSplitsTotal: 800000,
      paidExpensesTotal: 0,
      acceptedSentPaymentsTotal: 400000,
      remainingToPay: 400000,
      groupOwesYou: 0,
    },
    {
      id: 4,
      name: 'Noah Williams',
      phone: '9876543213',
      isHost: false,
      canViewAllBills: true,
      shareSplitsTotal: 800000,
      paidExpensesTotal: 0,
      acceptedSentPaymentsTotal: 0,
      remainingToPay: 800000,
      groupOwesYou: 0,
    },
  ],
  expenses: [
    {
      id: 'exp-1',
      groupId: '1',
      title: 'Apartment Monthly Rent',
      totalAmount: 2400000,
      splitType: 'equal',
      category: 'others',
      paymentStatus: 'Paid',
      status: 'Paid',
      date: '2026-11-01',
      paidByPerson: { id: 1, name: 'Vikram Sharma' },
      paidByPersonId: 1,
      splits: [
        { personId: 1, amount: 600000 },
        { personId: 2, amount: 600000 },
        { personId: 3, amount: 600000 },
        { personId: 4, amount: 600000 },
      ],
    },
    {
      id: 'exp-2',
      groupId: '1',
      title: 'Electricity & Power Bill',
      totalAmount: 480000,
      splitType: 'equal',
      category: 'others',
      paymentStatus: 'Half Paid',
      status: 'Half Paid',
      date: '2026-11-04',
      paidByPerson: { id: 1, name: 'Vikram Sharma' },
      paidByPersonId: 1,
      splits: [
        { personId: 1, amount: 120000 },
        { personId: 2, amount: 120000 },
        { personId: 3, amount: 120000 },
        { personId: 4, amount: 120000 },
      ],
    },
    {
      id: 'exp-3',
      groupId: '1',
      title: 'City Bus & Metro Passes',
      totalAmount: 220000,
      splitType: 'equal',
      category: 'bus',
      paymentStatus: 'Pending',
      status: 'Pending',
      date: '2026-11-03',
      paidByPerson: { id: 1, name: 'Vikram Sharma' },
      paidByPersonId: 1,
      splits: [
        { personId: 1, amount: 55000 },
        { personId: 2, amount: 55000 },
        { personId: 3, amount: 55000 },
        { personId: 4, amount: 55000 },
      ],
    },
    {
      id: 'exp-4',
      groupId: '1',
      title: 'Dinner & Groceries',
      totalAmount: 400000,
      splitType: 'equal',
      category: 'food',
      paymentStatus: 'Pending',
      status: 'Pending',
      date: '2026-11-02',
      paidByPerson: { id: 1, name: 'Vikram Sharma' },
      paidByPersonId: 1,
      splits: [
        { personId: 1, amount: 100000 },
        { personId: 2, amount: 100000 },
        { personId: 3, amount: 100000 },
        { personId: 4, amount: 100000 },
      ],
    },
    {
      id: 'exp-goa-1',
      groupId: '2',
      title: 'Beach Villa Stay',
      totalAmount: 1800000,
      splitType: 'equal',
      category: 'others',
      paymentStatus: 'Paid',
      status: 'Paid',
      date: '2026-10-10',
      paidByPerson: { id: 1, name: 'Vikram Sharma' },
      paidByPersonId: 1,
      splits: [
        { personId: 1, amount: 450000 },
        { personId: 2, amount: 450000 },
        { personId: 3, amount: 450000 },
        { personId: 4, amount: 450000 },
      ],
    },
    {
      id: 'exp-goa-2',
      groupId: '2',
      title: 'Car Rental',
      totalAmount: 900000,
      splitType: 'equal',
      category: 'bus',
      paymentStatus: 'Paid',
      status: 'Paid',
      date: '2026-10-12',
      paidByPerson: { id: 1, name: 'Vikram Sharma' },
      paidByPersonId: 1,
      splits: [
        { personId: 1, amount: 225000 },
        { personId: 2, amount: 225000 },
        { personId: 3, amount: 225000 },
        { personId: 4, amount: 225000 },
      ],
    },
    {
      id: 'exp-goa-3',
      groupId: '2',
      title: 'Group Dinner',
      totalAmount: 450000,
      splitType: 'equal',
      category: 'food',
      paymentStatus: 'Paid',
      status: 'Paid',
      date: '2026-10-14',
      paidByPerson: { id: 1, name: 'Vikram Sharma' },
      paidByPersonId: 1,
      splits: [
        { personId: 1, amount: 112500 },
        { personId: 2, amount: 112500 },
        { personId: 3, amount: 112500 },
        { personId: 4, amount: 112500 },
      ],
    },
  ],
  payments: [
    {
      id: 'pay-1',
      groupId: '1',
      fromPerson: { id: 2, name: 'Alex Morgan' },
      fromPersonId: 2,
      toPerson: { id: 1, name: 'Vikram Sharma' },
      toPersonId: 1,
      amount: 900000,
      status: 'accepted',
      mode: 'online',
      date: '2026-11-03',
    },
    {
      id: 'pay-2',
      groupId: '1',
      fromPerson: { id: 3, name: 'Maya Chen' },
      fromPersonId: 3,
      toPerson: { id: 1, name: 'Vikram Sharma' },
      toPersonId: 1,
      amount: 400000,
      status: 'accepted',
      mode: 'online',
      date: '2026-11-04',
    },
    {
      id: 'pay-goa-1',
      groupId: '2',
      fromPerson: { id: 2, name: 'Alex Morgan' },
      fromPersonId: 2,
      toPerson: { id: 1, name: 'Vikram Sharma' },
      toPersonId: 1,
      amount: 787500,
      status: 'accepted',
      mode: 'online',
      date: '2026-10-13',
    },
    {
      id: 'pay-goa-2',
      groupId: '2',
      fromPerson: { id: 3, name: 'Maya Chen' },
      fromPersonId: 3,
      toPerson: { id: 1, name: 'Vikram Sharma' },
      toPersonId: 1,
      amount: 787500,
      status: 'accepted',
      mode: 'online',
      date: '2026-10-14',
    },
    {
      id: 'pay-goa-3',
      groupId: '2',
      fromPerson: { id: 4, name: 'Noah Williams' },
      fromPersonId: 4,
      toPerson: { id: 1, name: 'Vikram Sharma' },
      toPersonId: 1,
      amount: 787500,
      status: 'accepted',
      mode: 'online',
      date: '2026-10-15',
    },
  ],
};

function getDemoState() {
  try {
    const raw = localStorage.getItem('expensesplitter_mock_state');
    if (raw) {
      const parsed = JSON.parse(raw);
      // The seed shape changed in v2 (group-scoped records, Goa fixture).
      // Saved demo state from an older seed is discarded so the fixes
      // actually apply instead of the stale saved state shadowing them.
      // Demo data is throwaway by design, so nothing real is lost.
      if (parsed && parsed.version === DEMO_STATE_VERSION) return parsed;
    }
  } catch {}
  return INITIAL_DEMO_STATE;
}

function saveDemoState(state) {
  try {
    localStorage.setItem('expensesplitter_mock_state', JSON.stringify(state));
  } catch {}
}

// ---------- Demo derivation helpers ----------
// The demo seed stores per-person totals, but those stored totals contradict
// the expenses/splits/payments they describe (and the old handlers mutated
// them incrementally, drifting further). Every figure the UI shows is
// therefore derived from the expense/split/payment records with the same net
// formula the backend uses (balanceService.js):
//   net = paidExpenses - shareSplits + acceptedSent - acceptedReceived
//   remainingToPay = max(0, -net); groupOwesYou = max(0, net)
// Stored per-person totals are never trusted. Expenses/payments recorded
// before group scoping existed carry no groupId and belong to group '1'.

function groupExpenses(state, groupId) {
  return state.expenses.filter((e) => String(e.groupId || '1') === String(groupId));
}

function groupPayments(state, groupId) {
  return state.payments.filter((p) => String(p.groupId || '1') === String(groupId));
}

function personName(state, personId) {
  const p = state.people.find((x) => x.id === personId);
  return p ? p.name : 'Unknown';
}

// Per-person ledger figures for one group, derived from that group's records.
function derivePersonFigures(state, groupId) {
  const expenses = groupExpenses(state, groupId);
  const payments = groupPayments(state, groupId);
  return state.people.map((person) => {
    const shareSplitsTotal = expenses.reduce(
      (sum, e) =>
        sum +
        (e.splits || [])
          .filter((s) => s.personId === person.id)
          .reduce((s2, s) => s2 + (s.amount || 0), 0),
      0
    );
    const paidExpensesTotal = expenses
      .filter((e) => e.paidByPersonId === person.id)
      .reduce((sum, e) => sum + (e.totalAmount || 0), 0);
    let acceptedSent = 0;
    let acceptedReceived = 0;
    let pendingSent = 0;
    payments.forEach((p) => {
      if (p.status === 'accepted') {
        if (p.fromPersonId === person.id) acceptedSent += p.amount || 0;
        if (p.toPersonId === person.id) acceptedReceived += p.amount || 0;
      } else if (p.status === 'pending' && p.fromPersonId === person.id) {
        pendingSent += p.amount || 0;
      }
    });
    const net = paidExpensesTotal - shareSplitsTotal + acceptedSent - acceptedReceived;
    return {
      ...person,
      shareSplitsTotal,
      paidExpensesTotal,
      acceptedSentPaymentsTotal: acceptedSent,
      acceptedReceivedPaymentsTotal: acceptedReceived,
      pendingSentPaymentsTotal: pendingSent,
      net,
      remainingToPay: Math.max(0, -net),
      groupOwesYou: Math.max(0, net),
    };
  });
}

function deriveGroupSummary(state, groupId, people) {
  const expenses = groupExpenses(state, groupId);
  const payments = groupPayments(state, groupId);
  const totalSpent = expenses.reduce((s, e) => s + (e.totalAmount || 0), 0);
  const totalReceived = payments
    .filter((p) => p.status === 'accepted')
    .reduce((s, p) => s + (p.amount || 0), 0);
  const totalPending = payments
    .filter((p) => p.status === 'pending')
    .reduce((s, p) => s + (p.amount || 0), 0);
  return {
    totalSpent,
    totalReceived,
    totalPending,
    isSettledReady: people.every((p) => (p.remainingToPay || 0) <= 0),
  };
}

// Itemized statement for one person in one group (mirrors
// personController.js getPersonStatement).
function buildPersonStatement(state, groupId, personId) {
  const people = derivePersonFigures(state, groupId);
  const person = people.find((p) => String(p.id) === String(personId));
  const group = state.groups.find((g) => String(g.id) === String(groupId));
  if (!person || !group) return null;
  const expenses = groupExpenses(state, groupId);
  const payments = groupPayments(state, groupId);

  const itemizedExpenses = expenses
    .flatMap((e) =>
      (e.splits || [])
        .filter((s) => s.personId === person.id)
        .map((s) => ({
          expenseId: e.id,
          title: e.title,
          date: e.date,
          description: e.description || '',
          totalAmount: e.totalAmount,
          personShare: s.amount,
          splitType: e.splitType,
          paidBy: (e.paidByPerson && e.paidByPerson.name) || personName(state, e.paidByPersonId),
          isPaidBySelf: e.paidByPersonId === person.id,
        }))
    )
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const personPayments = payments
    .filter((p) => p.fromPersonId === person.id || p.toPersonId === person.id)
    .map((p) => ({
      ...p,
      fromPerson: p.fromPerson || { id: p.fromPersonId, name: personName(state, p.fromPersonId) },
      toPerson: p.toPerson || { id: p.toPersonId, name: personName(state, p.toPersonId) },
      description: p.description || '',
      reference: p.reference || '',
    }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const hostPerson = state.people.find((p) => p.isHost);
  return {
    person: {
      id: person.id,
      name: person.name,
      phone: person.phone || '',
      note: person.note || '',
      isHost: person.isHost,
      shareEnabled: person.shareEnabled !== false,
    },
    group: {
      id: group.id,
      name: group.name,
      date: group.date,
      status: group.status,
      hostName: hostPerson ? hostPerson.name : 'Vikram Sharma',
      hostUsername: 'vikram',
      ...(group.hostUpi ? { hostUpi: group.hostUpi } : {}),
    },
    ...(group.hostUpi ? { hostUpi: group.hostUpi } : {}),
    summary: {
      shareSplitsTotal: person.shareSplitsTotal,
      paidExpensesTotal: person.paidExpensesTotal,
      acceptedSentTotal: person.acceptedSentPaymentsTotal,
      acceptedReceivedTotal: person.acceptedReceivedPaymentsTotal,
      pendingSentTotal: person.pendingSentPaymentsTotal,
      net: person.net,
      remainingToPay: person.remainingToPay,
      groupOwesYou: person.groupOwesYou,
    },
    expenses: itemizedExpenses,
    payments: personPayments,
  };
}

// Per-person analytics (mirrors analyticsService.js getPersonAnalytics):
// chronological remaining-dues series plus totals. Dates are YYYY-MM-DD.
function buildPersonAnalytics(state, groupId, personId) {
  const people = derivePersonFigures(state, groupId);
  const person = people.find((p) => String(p.id) === String(personId));
  if (!person) return null;
  const expenses = groupExpenses(state, groupId);
  const payments = groupPayments(state, groupId);

  const chronologicalItems = [];
  expenses.forEach((e) => {
    const split = (e.splits || []).find((s) => s.personId === person.id);
    if (split) {
      chronologicalItems.push({ date: e.date, type: 'expense', label: e.title, amount: split.amount });
    }
  });

  let totalPaid = 0;
  let totalPending = 0;
  const pendingMarkers = [];
  payments
    .filter((p) => p.fromPersonId === person.id)
    .forEach((p) => {
      if (p.status === 'accepted') {
        totalPaid += p.amount || 0;
        chronologicalItems.push({
          date: p.date,
          type: 'payment',
          label: p.description || 'Payment',
          amount: p.amount,
        });
      } else if (p.status === 'pending') {
        totalPending += p.amount || 0;
        pendingMarkers.push({ date: p.date, amount: p.amount });
      }
    });

  chronologicalItems.sort((a, b) => new Date(a.date) - new Date(b.date));
  let runningDue = 0;
  const series = chronologicalItems.map((item) => {
    if (item.type === 'expense') {
      runningDue += item.amount;
    } else {
      runningDue = Math.max(0, runningDue - item.amount);
    }
    return { date: item.date, label: item.label, kind: item.type, remaining: runningDue };
  });

  return {
    totals: {
      share: person.shareSplitsTotal,
      paid: totalPaid,
      pending: totalPending,
      left: runningDue,
    },
    series,
    pendingMarkers,
    generatedAt: new Date().toISOString(),
  };
}

// Public share-link statement (mirrors shareController.js): totals plus a
// chronological passbook ledger with a running remaining balance.
function buildPublicStatement(state, groupId, personId) {
  const statement = buildPersonStatement(state, groupId, personId);
  if (!statement) return null;
  const { person, group, summary } = statement;

  const ledgerEvents = [];
  statement.expenses.forEach((e) => {
    ledgerEvents.push({
      type: 'expense_share',
      id: e.expenseId,
      date: e.date,
      title: e.title,
      description: e.description || '',
      amount: e.personShare,
      paidBy: e.paidBy,
      isPaidBySelf: e.isPaidBySelf,
    });
  });
  statement.payments.forEach((p) => {
    ledgerEvents.push({
      type: 'payment',
      id: p.id,
      date: p.date,
      amount: p.amount,
      mode: p.mode || 'online',
      status: p.status,
      description: p.description || '',
      reference: p.reference || '',
      rejectReason: p.rejectReason || '',
      isOutgoing: p.fromPersonId === person.id,
    });
  });
  ledgerEvents.sort((a, b) => new Date(a.date) - new Date(b.date));

  let currentNet = 0;
  const ledger = ledgerEvents.map((item) => {
    if (item.type === 'expense_share') {
      currentNet -= item.amount;
    } else if (item.type === 'payment' && item.status === 'accepted') {
      currentNet += item.isOutgoing ? item.amount : -item.amount;
    }
    return { ...item, runningNet: currentNet, runningRemaining: Math.max(0, -currentNet) };
  });

  return {
    person: {
      id: person.id,
      name: person.name,
      isClaimed: false,
      isLinkedToCurrentUser: false,
    },
    group: { id: group.id, name: group.name, status: group.status },
    totals: {
      totalShare: summary.shareSplitsTotal,
      totalPaid: summary.acceptedSentTotal,
      pendingPayments: summary.pendingSentTotal,
      remainingToPay: summary.remainingToPay,
      groupOwesYou: summary.groupOwesYou,
      net: summary.net,
    },
    ledger,
  };
}

// Full group bills for one friend (mirrors friendController.js
// getGroupBillsForFriend).
function buildGroupBills(state, groupId, personId) {
  const people = derivePersonFigures(state, groupId);
  const person = people.find((p) => String(p.id) === String(personId));
  if (!person) return { error: 'NOT_FOUND' };
  if (!person.canViewAllBills) return { error: 'PERMISSION_DENIED' };

  const expenses = groupExpenses(state, groupId);
  const data = expenses.map((exp) => ({
    id: exp.id,
    title: exp.title,
    date: exp.date,
    description: exp.description || '',
    totalAmount: exp.totalAmount,
    splitType: exp.splitType,
    paidByName: (exp.paidByPerson && exp.paidByPerson.name) || personName(state, exp.paidByPersonId),
    splits: (exp.splits || []).map((s) => ({
      memberName: personName(state, s.personId),
      shareAmount: s.amount,
      isSelfShare: s.personId === exp.paidByPersonId,
      isMine: s.personId === person.id,
    })),
  }));
  const members = people.map((m) => ({
    id: m.id,
    name: m.name,
    isHost: m.isHost,
    accountName: null,
    username: null,
  }));
  return { expenses: data, members };
}

// Demo admin users: the 4 demo people plus the demo admin account itself.
function demoAdminUsers(state) {
  const createdAt = '2026-11-01T00:00:00.000Z';
  const rows = [
    {
      id: 'demo-user-1',
      name: 'Vikram Sharma',
      username: 'vikram',
      email: 'vikram@example.com',
      phone: '9876543210',
      role: 'host',
      isActive: true,
      lastLoginAt: null,
      passwordChangedAt: null,
      createdAt,
      groupsHosted: state.groups.length,
      groupsLinked: 0,
    },
    ...state.people
      .filter((p) => !p.isHost)
      .map((p) => ({
        id: `demo-user-${p.id}`,
        name: p.name,
        username: p.name.split(' ')[0].toLowerCase(),
        email: `${p.name.split(' ')[0].toLowerCase()}@example.com`,
        phone: p.phone || '',
        role: 'user',
        isActive: true,
        lastLoginAt: null,
        passwordChangedAt: null,
        createdAt,
        groupsHosted: 0,
        groupsLinked: 1,
      })),
    {
      id: 'demo-admin-1',
      name: 'Admin',
      username: 'admin',
      email: 'admin@example.com',
      phone: '',
      role: 'admin',
      isActive: true,
      lastLoginAt: null,
      passwordChangedAt: null,
      createdAt,
      groupsHosted: 0,
      groupsLinked: 0,
    },
  ];
  return rows;
}

// System stats for the admin overview (mirrors adminController.js
// getSystemStats), derived from demo state.
function demoAdminStats(state) {
  const expenseVolume = state.expenses.reduce((s, e) => s + (e.totalAmount || 0), 0);
  const acceptedVolume = state.payments
    .filter((p) => p.status === 'accepted')
    .reduce((s, p) => s + (p.amount || 0), 0);
  const pendingPayments = state.payments.filter((p) => p.status === 'pending');
  const pendingVolume = pendingPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const signupsPerDay = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    signupsPerDay.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }
  return {
    users: { total: 5, active: 5, new7Days: 0, new30Days: 0 },
    groups: {
      total: state.groups.length,
      active: state.groups.filter((g) => g.status === 'active').length,
      settled: state.groups.filter((g) => g.status === 'settled').length,
      frozen: 0,
      deleted: 0,
    },
    expenses: { count: state.expenses.length, volume: expenseVolume, voidedCount: 0 },
    payments: {
      count: state.payments.length,
      acceptedVolume,
      pendingCount: pendingPayments.length,
      pendingVolume,
      pendingOlderCount: 0,
      pendingOlderVolume: 0,
      voidedCount: 0,
    },
    overview: {
      totalUsers: 5,
      newUsers7Days: 0,
      newUsers30Days: 0,
      activeGroups: state.groups.filter((g) => g.status === 'active').length,
      totalTracked: expenseVolume,
      totalPending: pendingVolume,
      pendingAlertDays: 3,
      pendingOlderCount: 0,
      pendingOlderVolume: 0,
      voidedRecords: 0,
      openResetRequests: 0,
      adminActionsToday: 0,
    },
    signupsPerDay,
    auditLogsTotal: 0,
    recentActivity: [],
  };
}

function demoAdminGroups(state) {
  return state.groups.map((g) => {
    const expenses = groupExpenses(state, g.id);
    return {
      id: g.id,
      name: g.name,
      description: g.description || '',
      status: g.status,
      isFrozen: false,
      frozenReason: null,
      frozenAt: null,
      isDeleted: false,
      createdBy: 'demo-user-1',
      createdAt: g.date,
      updatedAt: g.date,
      hostName: 'Vikram Sharma',
      hostUsername: 'vikram',
      hostEmail: 'vikram@example.com',
      memberCount: state.people.length,
      expenseCount: expenses.length,
      totalSpent: expenses.reduce((s, e) => s + (e.totalAmount || 0), 0),
    };
  });
}

// Group ledger for the admin inspection modal (mirrors
// adminController.js getAdminGroupLedger).
function demoAdminGroupLedger(state, groupId) {
  const group = state.groups.find((g) => String(g.id) === String(groupId));
  if (!group) return null;
  const people = derivePersonFigures(state, groupId);
  const expenses = groupExpenses(state, groupId);
  const payments = groupPayments(state, groupId);
  const summary = deriveGroupSummary(state, groupId, people);
  return {
    group: { ...group, isFrozen: false, isDeleted: false, createdBy: 'demo-user-1', createdAt: group.date, updatedAt: group.date },
    people,
    expenses,
    payments,
    balances: {
      people: people.map((p) => ({
        ...p,
        paid: p.paidExpensesTotal,
        rejectedPaymentsTotal: 0,
        pendingReceivedPaymentsTotal: 0,
      })),
      summary: { ...summary, totalAcceptedPayments: summary.totalReceived, totalPendingPayments: summary.totalPending, netSumCheck: 0 },
    },
  };
}

function demoAdminUserDetail(state, userId) {
  const users = demoAdminUsers(state);
  const user = users.find((u) => String(u.id) === String(userId));
  if (!user) return null;
  const isHostUser = user.id === 'demo-user-1';
  const groupsHosted = isHostUser
    ? state.groups.map((g) => ({ id: g.id, name: g.name, status: g.status, isFrozen: false, createdAt: g.date }))
    : [];
  const linkedProfiles = [];
  if (!isHostUser && user.role === 'user') {
    const personId = Number(String(user.id).replace('demo-user-', ''));
    const person = state.people.find((p) => p.id === personId);
    if (person) {
      state.groups.forEach((g) => {
        linkedProfiles.push({
          id: person.id,
          groupId: g.id,
          groupName: g.name,
          name: person.name,
          isHost: person.isHost,
          canViewAllBills: person.canViewAllBills,
        });
      });
    }
  }
  return { user, groupsHosted, linkedProfiles };
}

function handleOfflineFallback(config) {
  let url = String(config.url || '');
  try {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      url = new URL(url).pathname;
    }
  } catch {}
  const cleanUrl = url.split('?')[0].replace(/^\/api(?=\/|$)/, '') || '/';
  const method = String(config.method || 'get').toLowerCase();

  let data = {};
  try {
    data = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : config.data || {};
  } catch {
    data = {};
  }

  const state = getDemoState();

  // 1. Auth Login Fallback
  if (cleanUrl === '/auth/login' && method === 'post') {
    const rawUsername = data.username || 'vikram';
    const cleanUsername = rawUsername.trim().toLowerCase();
    // The Demo Host / Demo Admin buttons store their persona via
    // enableDemoMode() before calling login(): honour it so the returned
    // user (and role) matches the button that was tapped.
    let storedUser = null;
    try {
      const raw = localStorage.getItem('expensesplitter_demo_user');
      storedUser = raw ? JSON.parse(raw) : null;
    } catch {}
    const user =
      storedUser && storedUser.username === cleanUsername
        ? storedUser
        : cleanUsername === 'admin'
          ? {
              id: 'demo-admin-1',
              name: 'Admin',
              username: 'admin',
              role: 'admin',
              email: 'admin@example.com',
            }
          : {
              id: 'demo-user-1',
              name: cleanUsername === 'vikram' ? 'Vikram Sharma' : cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1),
              username: cleanUsername,
              role: 'host',
              email: `${cleanUsername}@example.com`,
            };
    enableDemoMode(user);
    return { success: true, data: { token: 'demo-token-active', user } };
  }

  // 2. Auth Logout Fallback
  if (cleanUrl === '/auth/logout' && method === 'post') {
    disableDemoMode();
    return { success: true, data: {} };
  }

  // 3. Auth Check Username
  if (cleanUrl.includes('check-username') || cleanUrl.includes('username-available')) {
    return { success: true, data: { available: true } };
  }

  // 4. Public Settings / Announcement
  if (cleanUrl.includes('/settings/public')) {
    return { success: true, data: { announcement: { enabled: false } } };
  }

  // 5. Auth Session Probe (/me)
  if (cleanUrl === '/me' && method === 'get') {
    let user = null;
    try {
      const stored = localStorage.getItem('expensesplitter_demo_user');
      user = stored ? JSON.parse(stored) : null;
    } catch {}
    if (!user) {
      user = {
        id: 'demo-user-1',
        name: 'Vikram Sharma',
        username: 'vikram',
        role: 'host',
        email: 'vikram@example.com',
      };
    }
    // Stats mirror meController.js / balanceService.js calculateUserStats,
    // derived from the demo records. The demo admin account is not a member
    // of any demo group, so its stats are honestly zero.
    let stats = {
      groupsHosted: 0,
      linkedProfiles: 0,
      totalOwedToMe: 0,
      totalIOwe: 0,
      pendingApprovals: 0,
    };
    let groups = [];
    if (user.role !== 'admin') {
      let totalOwedToMe = 0;
      let totalIOwe = 0;
      let pendingApprovals = 0;
      groups = state.groups.map((g) => {
        const people = derivePersonFigures(state, g.id);
        const hostPerson = people.find((p) => p.isHost);
        if (hostPerson) {
          totalOwedToMe += hostPerson.groupOwesYou || 0;
          totalIOwe += hostPerson.remainingToPay || 0;
        }
        pendingApprovals += groupPayments(state, g.id).filter((p) => p.status === 'pending').length;
        return {
          personId: hostPerson ? hostPerson.id : 1,
          groupId: g.id,
          groupName: g.name,
          groupStatus: g.status,
          isHost: true,
          canViewAllBills: true,
        };
      });
      stats = {
        groupsHosted: state.groups.length,
        linkedProfiles: 0,
        totalOwedToMe,
        totalIOwe,
        pendingApprovals,
      };
    }
    return {
      success: true,
      data: { user, stats, groups, recoveryCodesRemaining: 8, remainingRecoveryCodes: 8 },
    };
  }

  // 6. Groups List
  if ((cleanUrl === '/groups' || cleanUrl === '/groups/') && method === 'get') {
    return {
      success: true,
      data: {
        hosted: state.groups,
        member: [],
      },
    };
  }

  // 7. Create Group
  if ((cleanUrl === '/groups' || cleanUrl === '/groups/') && method === 'post') {
    const newGroup = {
      id: String(Date.now()),
      name: data.name || 'New Household',
      description: data.description || '',
      status: 'active',
      date: new Date().toISOString().split('T')[0],
      hostUpi: data.hostUpi || '',
    };
    state.groups.unshift(newGroup);
    saveDemoState(state);
    return { success: true, data: newGroup };
  }

  // 8. Update Group (PATCH)
  const groupPatchMatch = cleanUrl.match(/^\/groups\/([^/]+)$/);
  if (groupPatchMatch && method === 'patch') {
    const gId = groupPatchMatch[1];
    const grp = state.groups.find((g) => g.id === gId) || state.groups[0];
    if (data.name) grp.name = data.name;
    if (data.description !== undefined) grp.description = data.description;
    if (data.hostUpi !== undefined) grp.hostUpi = data.hostUpi;
    saveDemoState(state);
    return { success: true, data: grp };
  }

  // 9. Settle Group
  if (cleanUrl.includes('/settle') && method === 'post') {
    const settleMatch = cleanUrl.match(/^\/groups\/([^/]+)\/settle$/);
    const grp = (settleMatch && state.groups.find((g) => String(g.id) === settleMatch[1])) || state.groups[0];
    if (grp) grp.status = 'settled';
    saveDemoState(state);
    return { success: true, data: { message: 'Group settled successfully' } };
  }

  // 10. Reopen Group
  if (cleanUrl.includes('/reopen') && method === 'post') {
    const reopenMatch = cleanUrl.match(/^\/(?:admin\/)?groups\/([^/]+)\/reopen$/);
    const grp = (reopenMatch && state.groups.find((g) => String(g.id) === reopenMatch[1])) || state.groups[0];
    if (grp) grp.status = 'active';
    saveDemoState(state);
    return { success: true, data: { message: 'Group reopened successfully' } };
  }

  // 10b. Delete Group (DELETE /groups/:groupId)
  const groupDeleteMatch = cleanUrl.match(/^\/groups\/([^/]+)$/);
  if (groupDeleteMatch && method === 'delete') {
    const gId = groupDeleteMatch[1];
    state.groups = state.groups.filter((g) => String(g.id) !== String(gId));
    saveDemoState(state);
    return { success: true, data: { message: 'Group deleted successfully' } };
  }

  // 11. Group Detail (GET /groups/:groupId)
  const groupMatch = cleanUrl.match(/^\/groups\/([^/]+)$/);
  if (groupMatch && method === 'get') {
    const gId = groupMatch[1];
    const grp = state.groups.find((g) => g.id === gId) || state.groups[0];
    const people = derivePersonFigures(state, grp.id);
    const summary = deriveGroupSummary(state, grp.id, people);

    return {
      success: true,
      data: {
        group: grp,
        people,
        summary,
        isHost: true,
      },
    };
  }

  // 12. Expenses List
  if (cleanUrl.includes('/expenses') && method === 'get' && !cleanUrl.startsWith('/admin/')) {
    const listMatch = cleanUrl.match(/\/groups\/([^/]+)\/expenses/);
    const listGroupId = listMatch ? listMatch[1] : null;
    const list = listGroupId ? groupExpenses(state, listGroupId) : state.expenses;
    return { success: true, data: list };
  }

  // 13. Add Expense
  if (cleanUrl.includes('/expenses') && method === 'post' && !cleanUrl.startsWith('/admin/')) {
    const totalAmount = Number(data.totalAmount || 0);
    const payer = state.people.find((p) => p.id === data.paidByPersonId) || state.people[0];
    const expenseGroupMatch = cleanUrl.match(/\/groups\/([^/]+)\/expenses/);
    const newExp = {
      id: `exp-${Date.now()}`,
      groupId: expenseGroupMatch ? expenseGroupMatch[1] : '1',
      title: data.title || 'Shared Expense',
      totalAmount,
      splitType: data.splitType || 'equal',
      date: data.date || new Date().toISOString().split('T')[0],
      paidByPerson: payer,
      paidByPersonId: payer.id,
      category: data.category || 'others',
      paymentStatus: data.paymentStatus || data.status || 'Pending',
      status: data.paymentStatus || data.status || 'Pending',
      description: data.description || '',
      splits: data.splits || [],
    };
    state.expenses.unshift(newExp);

    // Per-person figures are derived from expenses/splits/payments on read,
    // so no stored totals are updated here.
    saveDemoState(state);
    return { success: true, data: newExp };
  }

  // 13b. Update Expense
  const expUpdateMatch = cleanUrl.match(/\/expenses\/([^/]+)$/);
  if (expUpdateMatch && (method === 'patch' || method === 'put')) {
    const expId = expUpdateMatch[1];
    const exp = state.expenses.find((e) => String(e.id) === String(expId));
    if (exp) {
      if (data.title !== undefined) exp.title = data.title;
      if (data.totalAmount !== undefined) exp.totalAmount = Number(data.totalAmount);
      if (data.date !== undefined) exp.date = data.date;
      if (data.category !== undefined) exp.category = data.category;
      if (data.paymentStatus !== undefined || data.status !== undefined) {
        exp.paymentStatus = data.paymentStatus || data.status;
        exp.status = exp.paymentStatus;
      }
      if (data.description !== undefined) exp.description = data.description;
      saveDemoState(state);
      return { success: true, data: exp };
    }
  }

  // 14. Accept Payment
  const acceptMatch = cleanUrl.match(/\/payments\/([^/]+)\/accept$/);
  if (acceptMatch && method === 'post') {
    const payId = acceptMatch[1];
    const p = state.payments.find((pay) => pay.id === payId);
    if (p) {
      p.status = 'accepted';
    }
    // Per-person figures are derived from payments on read.
    saveDemoState(state);
    return { success: true, data: p || {} };
  }

  // 15. Reject Payment
  const rejectMatch = cleanUrl.match(/\/payments\/([^/]+)\/reject$/);
  if (rejectMatch && method === 'post') {
    const payId = rejectMatch[1];
    const p = state.payments.find((pay) => pay.id === payId);
    if (p) {
      p.status = 'rejected';
      p.rejectReason = data.reason || 'Rejected by host';
    }
    saveDemoState(state);
    return { success: true, data: p || {} };
  }

  // 15b. Undo Payment (host removes an accepted payment record)
  const undoMatch = cleanUrl.match(/\/payments\/([^/]+)$/);
  if (undoMatch && method === 'delete') {
    const payId = undoMatch[1];
    state.payments = state.payments.filter((pay) => String(pay.id) !== String(payId));
    // Per-person figures are derived from payments on read.
    saveDemoState(state);
    return { success: true, data: {} };
  }

  // 16. Payments List
  if (cleanUrl.includes('/payments') && method === 'get' && !cleanUrl.startsWith('/admin/') && !cleanUrl.startsWith('/friend/')) {
    const payListMatch = cleanUrl.match(/\/groups\/([^/]+)\/payments/);
    const payListGroupId = payListMatch ? payListMatch[1] : null;
    const list = payListGroupId ? groupPayments(state, payListGroupId) : state.payments;
    return { success: true, data: list };
  }

  // 17. Add Payment (Write Amount Paid)
  if (cleanUrl.includes('/payments') && method === 'post' && !cleanUrl.startsWith('/admin/') && !cleanUrl.startsWith('/friend/')) {
    const fromPerson = state.people.find((p) => p.id === data.fromPersonId) || state.people[0];
    const toPerson = state.people.find((p) => p.id === data.toPersonId) || state.people[0];
    const amountNum = Number(data.amount || 0);
    const paymentGroupMatch = cleanUrl.match(/\/groups\/([^/]+)\/payments/);

    const newPayment = {
      id: `pay-${Date.now()}`,
      groupId: paymentGroupMatch ? paymentGroupMatch[1] : '1',
      fromPerson,
      fromPersonId: data.fromPersonId,
      toPerson,
      toPersonId: data.toPersonId,
      expenseId: data.expenseId || null,
      amount: amountNum,
      status: 'accepted',
      mode: data.mode || 'online',
      date: data.date || new Date().toISOString().split('T')[0],
    };
    state.payments.unshift(newPayment);

    // Per-person figures are derived from payments on read.
    saveDemoState(state);
    return { success: true, data: newPayment };
  }

  // 18. Add Roommate / Person
  if (cleanUrl.includes('/people') && method === 'post') {
    const newPerson = {
      id: Date.now(),
      name: data.name || 'New Roommate',
      phone: data.phone || '',
      isHost: false,
      canViewAllBills: true,
      shareSplitsTotal: 0,
      paidExpensesTotal: 0,
      acceptedSentPaymentsTotal: 0,
      remainingToPay: 0,
      groupOwesYou: 0,
    };
    state.people.push(newPerson);
    saveDemoState(state);
    return { success: true, data: newPerson };
  }

  // 19. Delete Person
  const deletePersonMatch = cleanUrl.match(/\/people\/([^/]+)$/);
  if (deletePersonMatch && method === 'delete') {
    const pId = Number(deletePersonMatch[1]);
    state.people = state.people.filter((p) => p.id !== pId);
    saveDemoState(state);
    return { success: true, data: {} };
  }

  // 19.5 Update Person Permissions (canViewAllBills toggle)
  const permMatch = cleanUrl.match(/\/people\/([^/]+)\/permissions$/);
  if (permMatch && method === 'patch') {
    const pId = Number(permMatch[1]);
    const p = state.people.find((person) => person.id === pId);
    if (p && data.canViewAllBills !== undefined) {
      p.canViewAllBills = Boolean(data.canViewAllBills);
    }
    saveDemoState(state);
    return { success: true, data: p || {} };
  }

  // 19.6 Bulk Set View All Bills Toggle
  if (cleanUrl.includes('/bulk') && method === 'patch') {
    const enabled = Boolean(data.enabled ?? data.canViewAllBills ?? true);
    state.people.forEach((p) => {
      p.canViewAllBills = enabled;
    });
    saveDemoState(state);
    return { success: true, data: { enabled } };
  }

  // 20. Friend Passbook — linked profiles (friendController.js
  // getLinkedProfiles). The demo user is the host of the demo groups and
  // has no linked friend profile, so this faithfully returns [] and the
  // passbook renders its empty state instead of crashing.
  if (cleanUrl === '/friend/profiles' && method === 'get') {
    return { success: true, data: [] };
  }

  // 20a. Friend analytics for one profile (analyticsService.js
  // getPersonAnalytics).
  const friendAnalyticsMatch = cleanUrl.match(/^\/me\/profiles\/([^/]+)\/analytics$/);
  if (friendAnalyticsMatch && method === 'get') {
    const personId = friendAnalyticsMatch[1];
    // The friend profile belongs to group '1' in demo data unless the caller
    // is viewing group '2'; analytics are per-person, so search both groups.
    let analytics = null;
    for (const g of state.groups) {
      analytics = buildPersonAnalytics(state, g.id, personId);
      if (analytics) break;
    }
    if (!analytics) {
      return { success: false, error: { code: 'PROFILE_NOT_FOUND', message: 'Profile not found.' } };
    }
    return { success: true, data: analytics };
  }

  // 20b. Itemized statement for one person (personController.js
  // getPersonStatement). Kept separate from the public /s/ share link.
  const statementMatch = cleanUrl.match(/^\/groups\/([^/]+)\/people\/([^/]+)\/statement$/);
  if (statementMatch && method === 'get') {
    const statement = buildPersonStatement(state, statementMatch[1], statementMatch[2]);
    if (!statement) {
      return { success: false, error: { code: 'PERSON_NOT_FOUND', message: 'Person not found.' } };
    }
    return { success: true, data: statement };
  }

  // 20c. Full group bills for one friend (friendController.js
  // getGroupBillsForFriend).
  const groupBillsMatch = cleanUrl.match(/^\/friend\/profiles\/([^/]+)\/group-bills$/);
  if (groupBillsMatch && method === 'get') {
    const personId = groupBillsMatch[1];
    // The profile's group is not in the URL; search the demo groups.
    let result = null;
    for (const g of state.groups) {
      result = buildGroupBills(state, g.id, personId);
      if (!result.error) break;
    }
    if (!result || result.error === 'NOT_FOUND') {
      return { success: false, error: { code: 'NOT_FOUND', message: 'Profile not found.' } };
    }
    if (result.error === 'PERMISSION_DENIED') {
      return { success: false, error: { code: 'PERMISSION_DENIED', message: 'The host has not granted you access to view all bills.' } };
    }
    return { success: true, data: result };
  }

  // 20d. Friend submits a repayment (friendController.js
  // submitFriendPayment): created pending, awaiting host approval.
  if (cleanUrl === '/friend/payments' && method === 'post') {
    const group = state.groups.find((g) => String(g.id) === String(data.groupId)) || state.groups[0];
    if (group.status !== 'active') {
      return { success: false, error: { code: 'GROUP_SETTLED', message: 'This group is settled and locked.' } };
    }
    const fromPerson = state.people.find((p) => String(p.id) === String(data.personId));
    const hostPerson = state.people.find((p) => p.isHost);
    if (!fromPerson || !hostPerson) {
      return { success: false, error: { code: 'NOT_FOUND', message: 'Profile not found.' } };
    }
    const newPayment = {
      id: `pay-${Date.now()}`,
      groupId: group.id,
      fromPerson: { id: fromPerson.id, name: fromPerson.name },
      fromPersonId: fromPerson.id,
      toPerson: { id: hostPerson.id, name: hostPerson.name },
      toPersonId: hostPerson.id,
      amount: Number(data.amount || 0),
      status: 'pending',
      mode: data.mode || 'online',
      date: data.date || new Date().toISOString().split('T')[0],
      description: data.description || '',
      reference: data.reference || '',
    };
    state.payments.unshift(newPayment);
    saveDemoState(state);
    return { success: true, data: newPayment };
  }

  // 20e. Friend resubmits (edits) a rejected repayment.
  const friendResubmitMatch = cleanUrl.match(/^\/friend\/payments\/([^/]+)$/);
  if (friendResubmitMatch && (method === 'patch' || method === 'put')) {
    const pay = state.payments.find((p) => String(p.id) === String(friendResubmitMatch[1]));
    if (pay) {
      if (data.amount !== undefined) pay.amount = Number(data.amount);
      if (data.mode !== undefined) pay.mode = data.mode;
      if (data.reference !== undefined) pay.reference = data.reference;
      if (data.description !== undefined) pay.description = data.description;
      if (data.date !== undefined) pay.date = data.date;
      pay.status = 'pending';
      saveDemoState(state);
    }
    return { success: true, data: pay || {} };
  }

  // 21. Admin: system stats (adminController.js getSystemStats).
  if (cleanUrl === '/admin/stats' && method === 'get') {
    return { success: true, data: demoAdminStats(state) };
  }

  // 21a. Admin: users list (adminController.js getUsers).
  if (cleanUrl === '/admin/users' && method === 'get') {
    let users = demoAdminUsers(state);
    const params = new URLSearchParams(url.split('?')[1] || '');
    const search = (params.get('search') || '').trim().toLowerCase();
    const role = params.get('role') || '';
    const status = params.get('status') || '';
    if (search) {
      users = users.filter((u) =>
        [u.name, u.username, u.email, u.phone].some((v) => (v || '').toLowerCase().includes(search))
      );
    }
    if (role) users = users.filter((u) => u.role === role);
    if (status === 'active') users = users.filter((u) => u.isActive);
    if (status === 'disabled') users = users.filter((u) => !u.isActive);
    if (params.get('neverLoggedIn') === 'true') users = users.filter((u) => !u.lastLoginAt);
    return {
      success: true,
      data: { users, pagination: { total: users.length, page: 1, limit: 20, totalPages: 1 } },
    };
  }

  // 21b. Admin: single user detail (adminController.js getUserDetail).
  const adminUserMatch = cleanUrl.match(/^\/admin\/users\/([^/]+)$/);
  if (adminUserMatch && method === 'get') {
    const detail = demoAdminUserDetail(state, adminUserMatch[1]);
    if (!detail) {
      return { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found.' } };
    }
    return { success: true, data: detail };
  }

  // 21c. Admin: reset credential (adminController.js
  // generateResetCredential). Clearly a demo credential: it cannot reset
  // any real account.
  const adminResetMatch = cleanUrl.match(/^\/admin\/users\/([^/]+)\/reset-credential$/);
  if (adminResetMatch && method === 'post') {
    const target = demoAdminUsers(state).find((u) => String(u.id) === String(adminResetMatch[1]));
    const hours = parseInt(data.expiresInHours, 10) || 1;
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    const code = `DEMO-${String(adminResetMatch[1]).slice(-4).toUpperCase()}-0000`;
    return {
      success: true,
      data: {
        username: target ? target.username : 'unknown',
        link: `${origin}/reset-password?code=${code}`,
        code,
        expiresAt,
        whatsappMessage: `Demo reset link (does not work on a real account): ${origin}/reset-password?code=${code} — expires in ${hours} hour(s).`,
      },
    };
  }

  // 21d. Admin: groups list (adminController.js getAdminGroups).
  if (cleanUrl === '/admin/groups' && method === 'get') {
    let groups = demoAdminGroups(state);
    const params = new URLSearchParams(url.split('?')[1] || '');
    const search = (params.get('search') || '').trim().toLowerCase();
    const status = params.get('status') || '';
    if (search) {
      groups = groups.filter((g) => [g.name, g.description, g.hostName, g.hostUsername].some((v) => (v || '').toLowerCase().includes(search)));
    }
    if (status) groups = groups.filter((g) => g.status === status);
    if (params.get('frozen') === 'true') groups = groups.filter((g) => g.isFrozen);
    if (params.get('deleted') === 'true') groups = groups.filter((g) => g.isDeleted);
    return {
      success: true,
      data: { groups, pagination: { total: groups.length, page: 1, limit: 20, totalPages: 1 } },
    };
  }

  // 21e. Admin: group ledger inspection (adminController.js
  // getAdminGroupLedger).
  const adminGroupMatch = cleanUrl.match(/^\/admin\/groups\/([^/]+)$/);
  if (adminGroupMatch && method === 'get') {
    const ledger = demoAdminGroupLedger(state, adminGroupMatch[1]);
    if (!ledger) {
      return { success: false, error: { code: 'GROUP_NOT_FOUND', message: 'Group not found.' } };
    }
    return { success: true, data: ledger };
  }

  // 21f. Admin: system settings (adminController.js getAdminSettings).
  if (cleanUrl === '/admin/settings' && method === 'get') {
    return {
      success: true,
      data: {
        allowRegistration: true,
        pendingAlertDays: 3,
        announcement: { enabled: false, message: '', level: 'info' },
      },
    };
  }

  // 21g. Admin: audit logs (empty in demo).
  if (cleanUrl === '/admin/audit-logs' && method === 'get') {
    return { success: true, data: { logs: [], pagination: { total: 0, page: 1, limit: 20, totalPages: 1 } } };
  }

  // 21h. Admin: reset requests queue (empty in demo).
  if (cleanUrl === '/admin/reset-requests' && method === 'get') {
    return { success: true, data: { requests: [], openCount: 0 } };
  }

  // 21i. Admin: integrity report (empty in demo).
  if (cleanUrl === '/admin/integrity' && method === 'get') {
    return {
      success: true,
      data: { status: 'clean', checkedAt: new Date().toISOString(), durationMs: 0, issues: [] },
    };
  }

  // 21j. Admin: oversight payments / expenses lists.
  if (cleanUrl === '/admin/payments' && method === 'get') {
    const payments = state.payments.map((p) => ({
      ...p,
      fromPersonName: personName(state, p.fromPersonId),
      toPersonName: personName(state, p.toPersonId),
    }));
    return { success: true, data: { payments, pagination: { total: payments.length, page: 1, limit: 25, totalPages: 1 } } };
  }
  if (cleanUrl === '/admin/expenses' && method === 'get') {
    const expenses = state.expenses.map((e) => ({
      ...e,
      paidByName: personName(state, e.paidByPersonId),
    }));
    return { success: true, data: { expenses, pagination: { total: expenses.length, page: 1, limit: 25, totalPages: 1 } } };
  }

  // 21k. Admin: share links (none in demo).
  if (cleanUrl === '/admin/share-links' && method === 'get') {
    return { success: true, data: { links: [] } };
  }

  // 22. Public share link: statement (shareController.js). The demo share
  // token stands in for the first non-host member (Alex Morgan, group 1).
  const publicAnalyticsMatch = cleanUrl.match(/^\/s\/([^/]+)\/analytics$/);
  if (publicAnalyticsMatch && method === 'get') {
    const analytics = buildPersonAnalytics(state, '1', 2);
    return { success: true, data: analytics };
  }
  const publicStatementMatch = cleanUrl.match(/^\/s\/([^/]+)$/);
  if (publicStatementMatch && method === 'get') {
    const statement = buildPublicStatement(state, '1', 2);
    if (!statement) {
      return { success: false, error: { code: 'STATEMENT_NOT_FOUND', message: 'This shared statement link is invalid.' } };
    }
    return { success: true, data: statement };
  }
  const publicClaimMatch = cleanUrl.match(/^\/s\/([^/]+)\/claim$/);
  if (publicClaimMatch && method === 'post') {
    return { success: true, data: { alreadyClaimed: false } };
  }

  if (cleanUrl.includes('/invite') || cleanUrl.includes('/share-link')) {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    return {
      success: true,
      data: {
        code: 'ROOM2026',
        inviteUrl: `${origin}/invite/ROOM2026`,
        shareToken: 'demo-share-token-123',
        shareUrl: `${origin}/s/demo-share-token-123`,
      },
    };
  }

  // Default fallback
  return { success: true, data: {} };
}

api.interceptors.response.use(
  (response) => {
    handleRequestFinished(true);
    // A response arrived, so the server is reachable: even a
    // success:false / ECONNREFUSED body is a real server error to surface,
    // never a reason to silently switch an authenticated session into demo.
    return response.data;
  },
  async (error) => {
    const config = error.config;
    const status = error.response?.status;

    // No automatic demo fallback: demo mode used to switch itself on here
    // whenever the backend was unreachable and no real session existed,
    // which silently signed logged-out visitors in as the Vikram demo
    // account (an account they never made) and then kept them there, since
    // the flag persists in localStorage. An unreachable backend now
    // surfaces as an error and the app shows its server-waking state
    // instead. Demo mode starts only from an explicit user action
    // (enableDemoMode with explicit: true).

    handleRequestFinished(Boolean(error.response));

    const message =
      error.response?.data?.error?.message ||
      error.message ||
      'An unexpected error occurred';
    const code =
      error.response?.data?.error?.code ||
      (!error.response ? 'SERVER_UNREACHABLE' : 'UNKNOWN_ERROR');
    const details = error.response?.data?.error?.details || null;

    const customError = new Error(message);
    customError.status = status;
    customError.code = code;
    customError.details = details;

    if (status === 401 && code !== 'INVALID_ADMIN_PASSWORD') {
      clearStoredToken();
      const requestedUrl = error.config?.url;
      const isProtected = isProtectedEndpoint(requestedUrl);

      if (isProtected) {
        notifyUnauthorized();
        if (typeof window !== 'undefined' && !isRedirecting401) {
          const currentPath = window.location.pathname + window.location.search;
          const currentPathname = window.location.pathname;
          const isExemptPage =
            ['/login', '/register', '/forgot-password', '/reset-password', '/'].includes(currentPathname) ||
            currentPathname.startsWith('/s/') ||
            currentPathname.startsWith('/invite/');

          if (!isExemptPage) {
            isRedirecting401 = true;
            clearTimeout(redirectDebounceTimer);
            const nextParam = isValidNextUrl(currentPath)
              ? `?next=${encodeURIComponent(currentPath)}`
              : '';
            window.location.replace(`/login${nextParam}`);
            redirectDebounceTimer = setTimeout(() => {
              isRedirecting401 = false;
            }, 3000);
          }
        }
      }
    }

    return Promise.reject(customError);
  }
);

export default api;
