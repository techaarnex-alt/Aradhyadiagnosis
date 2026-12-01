/*
 * Offline test catalogue.
 *
 * The Test Catalogue screen and the test-booking picker normally read from the
 * /api/v1 backend. When this app is used without a backend (frontend-only sign-in)
 * these helpers answer the same requests from the built-in Aradhya catalogue
 * (src/constants/testCatalogue.js) so every test and its reference range is
 * available. Edits made on the Test Catalogue screen are kept in localStorage.
 */
import { ARADHYA_TESTS, ARADHYA_PANELS } from '../constants/testCatalogue';
import { LOCAL_AUTH } from '../constants';

const STORE_KEY = 'aradhya-diagnostic-local-catalogue';
const STORE_VERSION = 2;

export const CATALOGUE_CATEGORIES = [
  'Haematology',
  'Biochemistry',
  'Serology & Immunology',
  'Clinical Pathology',
  'Cytology',
  'Microbiology',
  'Endocrinology',
  'Histopathology',
  'Others',
  'Miscellaneous',
];

const slug = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const key = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export const isLocalCatalogueMode = () => {
  try {
    return localStorage.getItem(LOCAL_AUTH.modeKey) === 'local';
  } catch {
    return false;
  }
};

const buildSeed = () => {
  const used = new Set();
  const uniqueId = (name) => {
    const base = `ar-${slug(name) || 'test'}`;
    let id = base;
    let n = 2;
    while (used.has(id)) id = `${base}-${n++}`;
    used.add(id);
    return id;
  };
  const counters = {};
  const tests = ARADHYA_TESTS.map(([name, category, unit, referenceRange, rate]) => {
    counters[category] = (counters[category] || 0) + 1;
    const id = uniqueId(name);
    return {
      id,
      _id: id,
      code: '',
      name,
      shortName: '',
      category,
      testType: 'single_parameter',
      unit,
      referenceRange,
      rate,
      inputType: 'numeric',
      defaultResult: '',
      status: 'active',
      orderable: true,
      alertable: true,
      optional: false,
      order: counters[category],
      note: '',
      parameters: [],
    };
  });

  const byKey = new Map(tests.map((t) => [key(t.name), t]));
  ARADHYA_PANELS.forEach((panel) => {
    const test = byKey.get(key(panel.name));
    if (!test) return;
    test.testType = 'panel';
    test.shortName = panel.name;
    test.note = `${panel.title}. Reported parameter by parameter.`;
    test.parameters = panel.components.map(([name, unit, referenceRange], index) => ({
      id: `${test.id}-p${index + 1}`,
      name,
      unit,
      referenceRange,
      inputType: 'numeric',
      rate: 0,
      optional: false,
      order: index + 1,
    }));
  });
  return tests;
};

let cache = null;

const read = () => {
  if (cache) return cache;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && saved.version === STORE_VERSION && Array.isArray(saved.tests)) {
      cache = saved;
      return cache;
    }
  } catch {
    /* fall through to a fresh seed */
  }
  cache = { version: STORE_VERSION, categoryOrder: [...CATALOGUE_CATEGORIES], tests: buildSeed() };
  return cache;
};

const persist = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(cache));
  } catch {
    /* storage full or unavailable - keep working in memory */
  }
};

const withCount = (test) => ({
  ...test,
  parameterCount: Array.isArray(test.parameters) ? test.parameters.length : 0,
});

const categoryRank = (store, name) => {
  const index = store.categoryOrder.indexOf(name);
  return index === -1 ? store.categoryOrder.length : index;
};

const sorted = (store, list) =>
  [...list].sort(
    (a, b) =>
      categoryRank(store, a.category) - categoryRank(store, b.category) ||
      (a.order || 0) - (b.order || 0) ||
      String(a.name).localeCompare(String(b.name))
  );

export const localCatalogue = {
  /** Flat list used by /tests style calls. The array also exposes `.tests`. */
  tests() {
    const list = sorted(read(), read().tests).map(withCount);
    list.tests = list;
    return list;
  },

  /** Category groups used by the booking picker (/test-groups). */
  groups() {
    const store = read();
    return store.categoryOrder.map((name, index) => ({
      _id: `cat-${slug(name)}`,
      name,
      order: index + 1,
      category: name,
      recordType: 'catalog_category',
      tests: sorted(
        store,
        store.tests.filter((t) => t.category === name && t.status !== 'inactive' && t.orderable !== false)
      ).map(withCount),
    }));
  },

  categories() {
    const store = read();
    const categories = store.categoryOrder.map((name, index) => {
      const inCategory = store.tests.filter((t) => t.category === name);
      return {
        name,
        order: index + 1,
        catalogueTestCount: inCategory.length,
        nestedParameterCount: inCategory.reduce((sum, t) => sum + (t.parameters || []).length, 0),
      };
    });
    return {
      categories,
      totals: {
        catalogueTests: store.tests.length,
        nestedParameters: store.tests.reduce((sum, t) => sum + (t.parameters || []).length, 0),
      },
    };
  },

  list(category = 'All', params = {}) {
    const store = read();
    const query = String(params.search || '').trim().toLowerCase();
    let list = store.tests.filter((t) => category === 'All' || !category || t.category === category);
    if (params.testType && params.testType !== 'all') {
      list = list.filter((t) => {
        const multi = (t.parameters || []).length > 1;
        if (params.testType === 'panel') return t.testType === 'panel';
        if (params.testType === 'multi_parameter') return t.testType !== 'panel' && multi;
        return t.testType !== 'panel' && !multi;
      });
    }
    if (params.status && params.status !== 'all') {
      list = list.filter((t) => (t.status || 'active') === params.status);
    }
    if (query) {
      list = list.filter((t) =>
        [t.name, t.shortName, t.code, t.category, t.unit, t.referenceRange]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query))
      );
    }
    list = sorted(store, list);
    const limit = Math.max(1, Number(params.limit) || 25);
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(Math.max(1, Number(params.page) || 1), pages);
    return {
      tests: list.slice((page - 1) * limit, page * limit).map(withCount),
      pagination: { page, limit, total, pages },
    };
  },

  get(testId) {
    const test = read().tests.find((t) => t.id === testId || t._id === testId);
    if (!test) {
      const err = new Error('Test not found');
      err.status = 404;
      throw err;
    }
    return { ...test, parameters: (test.parameters || []).map((p) => ({ ...p })) };
  },

  create(category, payload = {}) {
    const store = read();
    const name = String(payload.name || '').trim();
    const taken = new Set(store.tests.map((t) => t.id));
    let id = `ar-${slug(name) || 'test'}`;
    let n = 2;
    while (taken.has(id)) id = `ar-${slug(name) || 'test'}-${n++}`;
    const cat = payload.category || category || 'Others';
    const order = Math.max(0, ...store.tests.filter((t) => t.category === cat).map((t) => t.order || 0)) + 1;
    const test = {
      status: 'active',
      orderable: true,
      alertable: true,
      optional: false,
      inputType: 'numeric',
      parameters: [],
      ...payload,
      id,
      _id: id,
      name,
      category: cat,
      order,
    };
    store.tests.push(test);
    if (!store.categoryOrder.includes(cat)) store.categoryOrder.push(cat);
    persist();
    return { ...test };
  },

  update(testId, payload = {}) {
    const store = read();
    const index = store.tests.findIndex((t) => t.id === testId || t._id === testId);
    if (index === -1) {
      const err = new Error('Test not found');
      err.status = 404;
      throw err;
    }
    const current = store.tests[index];
    const next = { ...current, ...payload, id: current.id, _id: current._id };
    if (next.category !== current.category && !store.categoryOrder.includes(next.category)) {
      store.categoryOrder.push(next.category);
    }
    store.tests[index] = next;
    persist();
    return { ...next };
  },

  remove(testId) {
    const store = read();
    store.tests = store.tests.filter((t) => t.id !== testId && t._id !== testId);
    persist();
    return { deleted: true };
  },

  reorderCategories(names = []) {
    const store = read();
    const known = names.filter((name) => store.categoryOrder.includes(name));
    store.categoryOrder = [...known, ...store.categoryOrder.filter((name) => !known.includes(name))];
    persist();
    return this.categories();
  },

  reorderTests(category, orderedIds = []) {
    const store = read();
    orderedIds.forEach((id, index) => {
      const test = store.tests.find((t) => t.id === id || t._id === id);
      if (test) test.order = index + 1;
    });
    persist();
    return { reordered: orderedIds.length };
  },

  reorderParameters(testId, orderedIds = []) {
    const store = read();
    const test = store.tests.find((t) => t.id === testId || t._id === testId);
    if (!test) return { reordered: 0 };
    const byId = new Map((test.parameters || []).map((p) => [p.id || p._id, p]));
    const ordered = orderedIds.map((id) => byId.get(id)).filter(Boolean);
    const rest = (test.parameters || []).filter((p) => !orderedIds.includes(p.id || p._id));
    test.parameters = [...ordered, ...rest].map((p, index) => ({ ...p, order: index + 1 }));
    persist();
    return { ...test };
  },

  addParameter(testId, payload = {}) {
    const store = read();
    const test = store.tests.find((t) => t.id === testId || t._id === testId);
    if (!test) return null;
    const id = `${test.id}-p${Date.now().toString(36)}`;
    const param = { inputType: 'numeric', rate: 0, optional: false, ...payload, id, order: (test.parameters || []).length + 1 };
    test.parameters = [...(test.parameters || []), param];
    persist();
    return { ...test };
  },

  updateParameter(testId, paramId, payload = {}) {
    const store = read();
    const test = store.tests.find((t) => t.id === testId || t._id === testId);
    if (!test) return null;
    test.parameters = (test.parameters || []).map((p) =>
      (p.id || p._id) === paramId ? { ...p, ...payload, id: p.id || p._id } : p
    );
    persist();
    return { ...test };
  },

  removeParameter(testId, paramId) {
    const store = read();
    const test = store.tests.find((t) => t.id === testId || t._id === testId);
    if (!test) return null;
    test.parameters = (test.parameters || [])
      .filter((p) => (p.id || p._id) !== paramId)
      .map((p, index) => ({ ...p, order: index + 1 }));
    persist();
    return { ...test };
  },
};

/**
 * Profiles (CBC, LFT, KFT, lipid, thyroid, iron, electrolytes) are booked as one
 * investigation but reported parameter by parameter. Given resolved booking rows,
 * replace each profile row with its component rows and carry the profile's rate on
 * the first component so the bill total is unchanged.
 */
export const expandPanelRows = (rows = []) => {
  const seen = new Set();
  const out = [];
  rows.forEach((row) => {
    const rowKey = key(row.name);
    const panel = ARADHYA_PANELS.find((p) => [p.name, p.title, ...p.aliases].some((a) => key(a) === rowKey));
    if (!panel || row.backendId || /^[a-f0-9]{24}$/i.test(String(row.id || ''))) {
      if (!seen.has(rowKey)) {
        seen.add(rowKey);
        out.push(row);
      }
      return;
    }
    panel.components.forEach(([name, unit, range], index) => {
      const k = key(name);
      if (seen.has(k)) return;
      seen.add(k);
      out.push({
        id: `${slug(panel.name)}-${slug(name)}`,
        name,
        category: row.category || panel.category,
        unit,
        range,
        rate: index === 0 ? Number(row.rate) || 0 : 0,
        panel: panel.title,
      });
    });
  });
  return out;
};
